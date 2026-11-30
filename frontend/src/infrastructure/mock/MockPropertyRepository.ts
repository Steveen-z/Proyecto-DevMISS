import type {
  CreatePropertyInput,
  MapBounds,
  NearbyQuery,
  Paginated,
  Property,
  PropertyFilters,
  PropertyStatus,
} from '@/domain/entities/Property';
import type { PropertyRepository } from '@/domain/repositories/PropertyRepository';
import { distanceKm, isInsideBounds } from '@/domain/services/geo';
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
    return vendedor?.whatsappVerificado
      ? { ...p, vendedorTelefono: vendedor.telefono, vendedorWhatsapp: true }
      : { ...p, vendedorTelefono: undefined, vendedorWhatsapp: false };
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
    const imagenes = await Promise.all(input.imagenes.slice(0, 4).map(fileToDataUrl));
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
