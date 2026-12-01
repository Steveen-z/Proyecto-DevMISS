/**
 * Entidades del dominio: no dependen de React, Next.js, Leaflet ni del backend.
 */

/** Tipos que acepta el backend (TIPOS_PROPIEDAD). */
export type PropertyType = 'CASA' | 'TERRENO' | 'LOTE';

/** Venta o renta (tipoOperacion en el backend). */
export type OperationType = 'VENTA' | 'RENTA';

/** Disponibilidad comercial del inmueble. */
export type PropertyStatus = 'DISPONIBLE' | 'RESERVADA' | 'VENDIDA';

/** Estado de moderación de la publicación (lo decide el ADMIN). */
export type ModerationStatus = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface PropertyLocation extends GeoPoint {
  departamento: string;
  municipio: string;
  colonia?: string;
  direccion?: string;
  referencia?: string;
}

export interface PropertyPhoto {
  id: string;
  url: string;
  portada: boolean;
}

/** Lo único editable tras publicar: título y descripción (la ubicación y los datos técnicos no). */
export interface PropertyInfoChanges {
  titulo?: string;
  descripcion?: string;
}

export interface PriceChangeResult {
  precioAnterior: number;
  precioNuevo: number;
  /** Clientes que tenían la propiedad guardada y recibieron el aviso de baja. */
  clientesNotificados: number;
}

/** Portada elegida en la edición: una foto que ya existe o una de las nuevas (por posición). */
export type CoverChoice = { kind: 'existing'; id: string } | { kind: 'new'; index: number };

/** Todo lo que el vendedor cambió en la pantalla de edición; se guarda con un solo botón. */
export interface PropertyEditDraft {
  titulo: string;
  descripcion: string;
  precio: number;
  /** Ids de fotos existentes que se quitarán. */
  removedPhotoIds: string[];
  newPhotos: File[];
  cover: CoverChoice | null;
}

/** Máximo de fotos por publicación (MAX_FOTOGRAFIAS en el backend). */
export const MAX_FOTOS = 10;

export interface Property {
  id: string;
  codigo: string;
  titulo: string;
  descripcion: string;
  tipo: PropertyType;
  operacion?: OperationType;
  estado: PropertyStatus;
  moderacion: ModerationStatus;
  motivoRechazo?: string;
  precio: number;
  habitaciones?: number;
  banos?: number;
  areaM2?: number;
  /** Sólo CASA. */
  areaConstruidaM2?: number;
  imagenes: string[];
  /** Fotos con su id (detalle): las usa el vendedor para quitar fotos o cambiar la portada. */
  fotos?: PropertyPhoto[];
  ubicacion: PropertyLocation;
  vendedorId?: string;
  vendedorNombre?: string;
  /** Teléfono del vendedor; sólo llega si su WhatsApp está verificado. */
  vendedorTelefono?: string;
  vendedorWhatsapp?: boolean;
  creadoEn?: string;
}

export interface PropertyFilters {
  texto?: string;
  ubicacion?: string;
  departamento?: string;
  tipo?: PropertyType | '';
  /** Varios tipos a la vez (ej. lotes y terrenos). */
  tipos?: PropertyType[];
  precioMin?: number;
  precioMax?: number;
  habitaciones?: number;
  page?: number;
  limit?: number;
}

/** Rectángulo visible del mapa (para "mostrar sólo lo visible en el mapa"). */
export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

/** Búsqueda por radio (PostGIS ST_DWithin en el backend). */
export interface NearbyQuery extends GeoPoint {
  radioKm: number;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreatePropertyInput {
  titulo: string;
  descripcion: string;
  tipo: PropertyType;
  operacion: OperationType;
  precio: number;
  habitaciones?: number;
  banos?: number;
  /** Área del terreno (obligatoria en el backend). */
  areaM2?: number;
  /** Área construida: obligatoria para CASA. */
  areaConstruidaM2?: number;
  ubicacion: PropertyLocation;
  imagenes: File[];
  /** Escritura u otro documento legal para que el ADMIN lo verifique. */
  documento?: File;
}

export const PROPERTY_TYPE_LABEL: Record<PropertyType, string> = {
  CASA: 'Casa',
  TERRENO: 'Terreno',
  LOTE: 'Lote',
};

export const OPERATION_LABEL: Record<OperationType, string> = {
  VENTA: 'Venta',
  RENTA: 'Renta',
};

export const PROPERTY_STATUS_LABEL: Record<PropertyStatus, string> = {
  DISPONIBLE: 'Disponible',
  RESERVADA: 'Reservada',
  VENDIDA: 'Vendida',
};

export const MODERATION_LABEL: Record<ModerationStatus, string> = {
  PENDIENTE: 'En revisión',
  APROBADA: 'Publicada',
  RECHAZADA: 'Rechazada',
};
