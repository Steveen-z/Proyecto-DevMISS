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
import { MAX_FOTOS } from '@/domain/entities/Property';
import type { ComparedProperty, Comparison, ComparisonSummary } from '@/domain/entities/Comparison';
import type { PropertyRepository } from '@/domain/repositories/PropertyRepository';
import { distanceKm, isInsideBounds } from '@/domain/services/geo';
import { whatsAppLink } from '@/domain/services/phone';
import { currentUser, db, delay, log, newId, requireUser, save } from './MockDb';

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** Catálogo público: sólo lo aprobado por el ADMIN. */
const published = () => db().properties.filter((p) => p.moderacion === 'APROBADA');

function matches(p: Property, f: PropertyFilters = {}): boolean {
  const haystack = normalize(
    [p.titulo, p.descripcion, p.ubicacion.departamento, p.ubicacion.municipio, p.ubicacion.colonia, p.tipo]
      .filter(Boolean)
      .join(' '),
  );
  if (f.texto) {
    const words = normalize(f.texto).split(/\s+/).filter(Boolean);
    if (!words.every((w) => haystack.includes(w) || String(p.precio).includes(w.replace(/[$,]/g, ''))))
      return false;
  }
  if (f.ubicacion && !haystack.includes(normalize(f.ubicacion))) return false;
  if (f.departamento && normalize(p.ubicacion.departamento) !== normalize(f.departamento)) return false;
  if (f.tipo && p.tipo !== f.tipo) return false;
  if (f.tipos?.length && !f.tipos.includes(p.tipo)) return false;
  if (f.precioMin !== undefined && p.precio < f.precioMin) return false;
  if (f.precioMax !== undefined && p.precio > f.precioMax) return false;
  if (f.habitaciones !== undefined && (p.habitaciones ?? 0) < f.habitaciones) return false;
  return true;
}

export class MockPropertyRepository implements PropertyRepository {
  async findAll(filters: PropertyFilters): Promise<Paginated<Property>> {
    await delay();
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 9;
    const list = published().filter((p) => matches(p, filters));
    return {
      data: list.slice((page - 1) * limit, page * limit),
      total: list.length,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(list.length / limit)),
    };
  }

  async findById(id: string): Promise<Property | null> {
    await delay(150);
    const p = db().properties.find((x) => x.id === id);
    if (!p) return null;
    // Las no aprobadas sólo las ven su vendedor y el admin.
    const u = currentUser();
    if (p.moderacion !== 'APROBADA' && !(u && (u.rol === 'ADMIN' || u.id === p.vendedorId))) return null;
    const vendedor = db().users.find((x) => x.id === p.vendedorId);
    const fotos = mockPhotos(p);
    return vendedor?.whatsappVerificado
      ? { ...p, fotos, vendedorTelefono: vendedor.telefono, vendedorWhatsapp: true }
      : { ...p, fotos, vendedorTelefono: undefined, vendedorWhatsapp: false };
  }

  /** Igual que el backend: wa.me con el número del vendedor; nunca a uno mismo. */
  async whatsappLink(id: string): Promise<string> {
    await delay(150);
    const u = requireUser();
    const p = db().properties.find((x) => x.id === id);
    if (!p) throw new Error('La publicación no está disponible');
    if (u.id === p.vendedorId) throw new Error('No puedes contactarte a ti mismo por tu propia publicación');
    const vendedor = db().users.find((x) => x.id === p.vendedorId);
    if (!vendedor?.telefono) throw new Error('El contacto del vendedor no está disponible');
    return whatsAppLink(vendedor.telefono, `Hola, me interesa tu publicación "${p.titulo}" (ref. ${p.id}) en InmobiSV.`);
  }

  /** Misma lógica que el backend (P12): 2 a 4 propiedades del mismo tipo y operación. */
  async compare(ids: string[]): Promise<Comparison> {
    await delay(200);
    requireUser();
    const unicos = [...new Set(ids)];
    if (unicos.length < 2 || unicos.length > 4) throw new Error('Selecciona de 2 a 4 propiedades para comparar');
    const props = unicos.map((id) => db().properties.find((p) => p.id === id));
    if (props.some((p) => !p)) throw new Error('Algunas propiedades ya no están disponibles');
    const list = props as Property[];
    if (new Set(list.map((p) => p.tipo)).size > 1) throw new Error('Solo se comparan propiedades del mismo tipo');
    if (new Set(list.map((p) => p.operacion ?? 'VENTA')).size > 1) throw new Error('Solo se comparan propiedades con la misma operación');

    const propiedades: ComparedProperty[] = list.map((p) => {
      const areaM2 = p.areaM2 ?? 0;
      return {
        id: p.id,
        titulo: p.titulo,
        tipo: p.tipo,
        operacion: p.operacion ?? 'VENTA',
        precio: p.precio,
        precioPorM2: areaM2 ? Math.round((p.precio / areaM2) * 100) / 100 : 0,
        areaM2,
        habitaciones: p.habitaciones,
        banos: p.banos,
        areaConstruidaM2: p.areaConstruidaM2,
        departamento: p.ubicacion.departamento,
        municipio: p.ubicacion.municipio,
        imagen: p.imagenes[0],
        disponible: p.moderacion === 'APROBADA' && p.estado === 'DISPONIBLE',
      };
    });
    const disponibles = propiedades.filter((p) => p.disponible);
    const mejor = (f: (p: ComparedProperty) => number, dir: 1 | -1) =>
      disponibles.reduce((a, b) => (f(b) * dir < f(a) * dir ? b : a)).id;
    const resumen: ComparisonSummary | null = disponibles.length
      ? {
          menorPrecio: mejor((p) => p.precio, 1),
          mayorArea: mejor((p) => p.areaM2, -1),
          menorPrecioPorM2: mejor((p) => p.precioPorM2, 1),
          ...(list[0].tipo === 'CASA'
            ? {
                masHabitaciones: mejor((p) => p.habitaciones ?? 0, -1),
                mayorAreaConstruida: mejor((p) => p.areaConstruidaM2 ?? 0, -1),
              }
            : {}),
        }
      : null;
    return { propiedades, resumen };
  }

  async findNearby(q: NearbyQuery): Promise<Property[]> {
    await delay();
    return published()
      .map((p) => ({ p, d: distanceKm(q, p.ubicacion) }))
      .filter(({ d }) => d <= q.radioKm)
      .sort((a, b) => a.d - b.d)
      .map(({ p }) => p);
  }

  async findInBounds(bounds: MapBounds, filters?: PropertyFilters): Promise<Property[]> {
    await delay(150);
    return published().filter((p) => isInsideBounds(p.ubicacion, bounds) && matches(p, filters));
  }

  async findMine(): Promise<Property[]> {
    await delay(150);
    const u = requireUser('VENDEDOR');
    return db().properties.filter((p) => p.vendedorId === u.id);
  }

  async create(input: CreatePropertyInput): Promise<Property> {
    await delay(400);
    const u = requireUser('VENDEDOR');
    const imagenes = await Promise.all(input.imagenes.slice(0, MAX_FOTOS).map(fileToDataUrl));
    const s = db();
    const property: Property = {
      id: newId('p'),
      codigo: `MB-${String(s.properties.length + 1).padStart(3, '0')}`,
      titulo: input.titulo,
      descripcion: input.descripcion,
      tipo: input.tipo,
      estado: 'DISPONIBLE',
      moderacion: 'PENDIENTE',
      precio: input.precio,
      habitaciones: input.habitaciones,
      banos: input.banos,
      areaM2: input.areaM2,
      imagenes: imagenes.length ? imagenes : [defaultImage(input.tipo)],
      ubicacion: input.ubicacion,
      vendedorId: u.id,
      vendedorNombre: u.nombreCompleto,
      creadoEn: new Date().toISOString(),
    };
    s.properties.unshift(property);
    if (input.documento) {
      s.documents.unshift({
        id: newId('d'),
        propiedadId: property.id,
        propiedadTitulo: property.titulo,
        vendedorNombre: u.nombreCompleto,
        tipo: 'Escritura',
        nombreArchivo: input.documento.name,
        estado: 'PENDIENTE',
        subidoEn: new Date().toISOString(),
      });
    }
    log('PUBLICACION_CREADA', `${property.titulo} (${property.codigo})`);
    save();
    return property;
  }

  private own(id: string): Property {
    const u = requireUser('VENDEDOR');
    const p = db().properties.find((x) => x.id === id && x.vendedorId === u.id);
    if (!p) throw new Error('No se encontró la publicación.');
    if (p.moderacion === 'RECHAZADA' || p.estado === 'VENDIDA') {
      throw new Error('Una publicación vendida, rentada o rechazada ya no se puede editar');
    }
    return p;
  }

  async updateInfo(id: string, changes: PropertyInfoChanges): Promise<void> {
    await delay(150);
    const p = this.own(id);
    if (changes.titulo !== undefined) p.titulo = changes.titulo.trim();
    if (changes.descripcion !== undefined) p.descripcion = changes.descripcion.trim();
    log('PUBLICACION_EDITADA', p.codigo);
    save();
  }

  async updatePrice(id: string, precio: number): Promise<PriceChangeResult> {
    await delay(150);
    const p = this.own(id);
    if (p.precio === precio) throw new Error('El nuevo precio es igual al precio actual');
    const precioAnterior = p.precio;
    p.precio = precio;
    log('PRECIO_CAMBIADO', `${p.codigo}: ${precioAnterior} -> ${precio}`);
    save();
    return { precioAnterior, precioNuevo: precio, clientesNotificados: 0 };
  }

  async addPhotos(id: string, files: File[]): Promise<PropertyPhoto[]> {
    await delay(300);
    const p = this.own(id);
    if (p.imagenes.length + files.length > MAX_FOTOS) {
      throw new Error(`Solo se permiten hasta ${MAX_FOTOS} fotografías por publicación`);
    }
    p.imagenes.push(...(await Promise.all(files.map(fileToDataUrl))));
    save();
    return mockPhotos(p);
  }

  /** En el mock el id de una foto es su URL (no cambia al reordenar). */
  async removePhoto(id: string, photoId: string): Promise<void> {
    await delay(150);
    const p = this.own(id);
    if (p.imagenes.length <= 1) throw new Error('La publicación debe conservar al menos una fotografía');
    const i = p.imagenes.indexOf(photoId);
    if (i === -1) throw new Error('La fotografía no existe en esta publicación');
    p.imagenes.splice(i, 1);
    save();
  }

  async setCoverPhoto(id: string, photoId: string): Promise<void> {
    await delay(150);
    const p = this.own(id);
    const i = p.imagenes.indexOf(photoId);
    if (i === -1) throw new Error('La fotografía no existe en esta publicación');
    const [foto] = p.imagenes.splice(i, 1);
    p.imagenes.unshift(foto);
    save();
  }

  async setAvailability(id: string, estado: PropertyStatus): Promise<Property> {
    await delay(150);
    const u = requireUser('VENDEDOR');
    const p = db().properties.find((x) => x.id === id && x.vendedorId === u.id);
    if (!p) throw new Error('No se encontró la publicación.');
    p.estado = estado;
    log('DISPONIBILIDAD_CAMBIADA', `${p.codigo} → ${estado}`);
    save();
    return p;
  }
}

/** La primera imagen es la portada; el id es la URL. */
function mockPhotos(p: Property): PropertyPhoto[] {
  return p.imagenes.map((url, i) => ({ id: url, url, portada: i === 0 }));
}

function defaultImage(tipo: Property['tipo']) {
  const map = { CASA: 'casa-2', APARTAMENTO: 'apartamento-1', TERRENO: 'terreno-1', LOTE: 'lote-1' } as const;
  return `/images/propiedades/${map[tipo]}.jpg`;
}

/** Reduce la imagen para poder guardarla en localStorage durante las pruebas. */
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 800 / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => reject(new Error(`No se pudo leer la imagen ${file.name}.`));
    img.src = url;
  });
}
