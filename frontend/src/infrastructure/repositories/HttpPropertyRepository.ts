import type {
  CreatePropertyInput,
  MapBounds,
  NearbyQuery,
  Paginated,
  PriceChangeResult,
  Property,
  PropertyFilters,
  PropertyInfoChanges,
  PropertyPhoto,
  PropertyStatus,
} from '@/domain/entities/Property';
import type { Comparison } from '@/domain/entities/Comparison';
import type { PropertyRepository } from '@/domain/repositories/PropertyRepository';
import { ApiError, apiRequest } from '../http/apiClient';
import { endpoints, MAX_LIMIT } from '../http/endpoints';
import { compressImage } from '../images/compressImage';
import { toComparison, toPhotos, toPaginated, toProperty, toPropertyList } from '../http/mappers';

/** Rango de radio que acepta el backend (RADIO_MIN_KM / RADIO_MAX_KM). */
const RADIO_MIN_KM = 0.1;
const RADIO_MAX_KM = 50;
const clampRadius = (km: number) => Math.min(RADIO_MAX_KM, Math.max(RADIO_MIN_KM, km));

/**
 * Traduce los filtros de la UI a FiltroPublicacionesDto. El backend rechaza
 * (400) cualquier parámetro que no conozca, así que sólo se envían estos.
 */
function filtersToQuery(f: PropertyFilters = {}) {
  // El backend filtra por un solo tipo; con varios se filtra en el navegador (ver onlyTypes).
  const tipoPropiedad = f.tipos?.length === 1 ? f.tipos[0] : f.tipos?.length ? undefined : f.tipo || undefined;
  const texto = [f.texto, f.ubicacion].map((t) => t?.trim()).filter(Boolean).join(' ');
  return {
    q: texto || undefined,
    departamento: f.departamento || undefined,
    tipoPropiedad,
    precioMin: f.precioMin,
    precioMax: f.precioMax,
    // habitacionesMin sólo se acepta junto con tipoPropiedad=CASA (422 si no).
    habitacionesMin: tipoPropiedad === 'CASA' ? f.habitaciones : undefined,
    page: f.page,
    limit: f.limit ? Math.min(f.limit, MAX_LIMIT) : undefined,
  };
}

function onlyTypes(list: Property[], f: PropertyFilters = {}): Property[] {
  return f.tipos && f.tipos.length > 1 ? list.filter((p) => f.tipos!.includes(p.tipo)) : list;
}

/** Distancia aproximada en km entre dos puntos (haversine). */
function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append('archivo', await compressImage(file));
  const res = await apiRequest<{ url: string }>(endpoints.files.image, { method: 'POST', body: form });
  return res.url;
}

export class HttpPropertyRepository implements PropertyRepository {
  async findAll(filters: PropertyFilters): Promise<Paginated<Property>> {
    const raw = await apiRequest(endpoints.properties.list, { query: filtersToQuery(filters) });
    const page = toPaginated(raw, filters.page ?? 1, filters.limit ?? 12);
    return { ...page, data: onlyTypes(page.data, filters) };
  }

  async findById(id: string): Promise<Property | null> {
    try {
      // La página de detalle no usa los puntos de interés: así no espera al servicio de mapas externo.
      return toProperty(await apiRequest(endpoints.properties.byId(id), { query: { puntosInteres: 'false' } }));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  }

  /** GET /publicaciones/:id/whatsapp -> { url: "https://wa.me/503XXXXXXXX?text=..." } */
  async whatsappLink(id: string): Promise<string> {
    const { url } = await apiRequest<{ url: string }>(endpoints.properties.whatsapp(id));
    return url;
  }

  /** POST /comparaciones { idsPublicaciones } -> vista lado a lado + resumen. */
  async compare(ids: string[]): Promise<Comparison> {
    const raw = await apiRequest(endpoints.comparisons.create, {
      method: 'POST',
      body: { idsPublicaciones: ids.map(Number) },
    });
    return toComparison(raw);
  }

  async findNearby({ lat, lng, radioKm }: NearbyQuery): Promise<Property[]> {
    const raw = await apiRequest(endpoints.properties.list, {
      query: { lat, lng, radioKm: clampRadius(radioKm), orden: 'DISTANCIA', limit: MAX_LIMIT },
    });
    return toPropertyList(raw);
  }

  /** El backend no tiene búsqueda por rectángulo: se busca por el círculo que lo cubre y se recorta. */
  async findInBounds(b: MapBounds, filters?: PropertyFilters): Promise<Property[]> {
    const lat = (b.north + b.south) / 2;
    const lng = (b.east + b.west) / 2;
    const radioKm = clampRadius(distanceKm(lat, lng, b.north, b.east));
    const raw = await apiRequest(endpoints.properties.list, {
      query: { ...filtersToQuery(filters), page: undefined, limit: MAX_LIMIT, lat, lng, radioKm },
    });
    return onlyTypes(toPropertyList(raw), filters).filter(
      (p) =>
        p.ubicacion.lat <= b.north &&
        p.ubicacion.lat >= b.south &&
        p.ubicacion.lng <= b.east &&
        p.ubicacion.lng >= b.west,
    );
  }

  async findMine(): Promise<Property[]> {
    return toPropertyList(await apiRequest(endpoints.properties.mine, { query: { limit: MAX_LIMIT } }));
  }

  /** 1) sube cada foto a /archivos/imagenes, 2) publica con las URLs (JSON). */
  async create(input: CreatePropertyInput): Promise<Property> {
    const urls: string[] = [];
    for (const file of input.imagenes) urls.push(await uploadImage(file));

    const u = input.ubicacion;
    const direccion = [u.direccion, u.referencia].filter(Boolean).join('. ');
    const body = {
      titulo: input.titulo,
      descripcion: input.descripcion,
      tipoOperacion: input.operacion,
      tipoPropiedad: input.tipo,
      precio: input.precio,
      ...(input.tipo === 'CASA'
        ? { casa: { habitaciones: input.habitaciones, banos: input.banos, areaConstruidaM2: input.areaConstruidaM2 } }
        : {}),
      terreno: { areaM2: input.areaM2 },
      ubicacion: {
        departamento: u.departamento,
        municipio: u.municipio,
        ...(u.colonia ? { distrito: u.colonia } : {}),
        ...(direccion ? { direccionDetalle: direccion.slice(0, 500) } : {}),
        latitud: Number(u.lat.toFixed(7)),
        longitud: Number(u.lng.toFixed(7)),
      },
      fotografias: urls.map((urlImagen, i) => ({ urlImagen, esPortada: i === 0 })),
    };
    const created = toProperty(await apiRequest(endpoints.properties.create, { method: 'POST', body }));

    // El backend guarda los documentos por vendedor (verificación), no por publicación.
    if (input.documento) {
      const form = new FormData();
      form.append('archivo', input.documento);
      const { ruta } = await apiRequest<{ ruta: string }>(endpoints.files.document, { method: 'POST', body: form });
      await apiRequest(endpoints.seller.documents, {
        method: 'POST',
        body: { tipoDocumento: 'COMPROBANTE_PROPIEDAD', rutaDocumento: ruta },
      });
    }
    return created;
  }

  /** DISPONIBLE -> reactivar, RESERVADA -> pausar, VENDIDA -> marcar vendida/rentada según la operación. */
  /** PATCH /publicaciones/:id con solo { titulo?, descripcion? } (el backend rechaza otros campos). */
  async updateInfo(id: string, changes: PropertyInfoChanges): Promise<void> {
    const body = {
      ...(changes.titulo !== undefined ? { titulo: changes.titulo.trim() } : {}),
      ...(changes.descripcion !== undefined ? { descripcion: changes.descripcion.trim() } : {}),
    };
    await apiRequest(endpoints.properties.byId(id), { method: 'PATCH', body });
  }

  /** PATCH /publicaciones/:id/precio -> { precioAnterior, precioNuevo, clientesNotificados } */
  async updatePrice(id: string, precio: number): Promise<PriceChangeResult> {
    const r = await apiRequest<PriceChangeResult>(endpoints.properties.price(id), {
      method: 'PATCH',
      body: { precio: Math.round(precio * 100) / 100 },
    });
    return {
      precioAnterior: Number(r.precioAnterior),
      precioNuevo: Number(r.precioNuevo),
      clientesNotificados: Number(r.clientesNotificados ?? 0),
    };
  }

  /** Sube cada foto (reducida) a /archivos/imagenes y luego las asocia a la publicación. */
  async addPhotos(id: string, files: File[]): Promise<PropertyPhoto[]> {
    const urls: string[] = [];
    for (const file of files) urls.push(await uploadImage(file));
    const raw = await apiRequest(endpoints.properties.photos(id), {
      method: 'POST',
      body: { fotografias: urls.map((urlImagen) => ({ urlImagen, esPortada: false })) },
    });
    return toPhotos(raw);
  }

  async removePhoto(id: string, photoId: string): Promise<void> {
    await apiRequest(endpoints.properties.photo(id, photoId), { method: 'DELETE' });
  }

  async setCoverPhoto(id: string, photoId: string): Promise<void> {
    await apiRequest(endpoints.properties.cover(id, photoId), { method: 'PATCH' });
  }

  async setAvailability(id: string, estado: PropertyStatus): Promise<Property> {
    let path: string;
    if (estado === 'DISPONIBLE') path = endpoints.properties.reactivate(id);
    else if (estado === 'RESERVADA') path = endpoints.properties.pause(id);
    else {
      const current = await this.findById(id);
      path = current?.operacion === 'RENTA' ? endpoints.properties.markRented(id) : endpoints.properties.markSold(id);
    }
    await apiRequest(path, { method: 'POST' });
    return toProperty(await apiRequest(endpoints.properties.byId(id)));
  }
}
