/**
 * Entidades del dominio: no dependen de React, Next.js, Leaflet ni del backend.
 */

export type PropertyType = 'CASA' | 'APARTAMENTO' | 'TERRENO' | 'LOTE';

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

export interface Property {
  id: string;
  codigo: string;
  titulo: string;
  descripcion: string;
  tipo: PropertyType;
  estado: PropertyStatus;
  moderacion: ModerationStatus;
  motivoRechazo?: string;
  precio: number;
  habitaciones?: number;
  banos?: number;
  areaM2?: number;
  imagenes: string[];
  ubicacion: PropertyLocation;
  vendedorId?: string;
  vendedorNombre?: string;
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
  precio: number;
  habitaciones?: number;
  banos?: number;
  areaM2?: number;
  ubicacion: PropertyLocation;
  imagenes: File[];
  /** Escritura u otro documento legal para que el ADMIN lo verifique. */
  documento?: File;
}

export const PROPERTY_TYPE_LABEL: Record<PropertyType, string> = {
  CASA: 'Casa',
  APARTAMENTO: 'Apartamento',
  TERRENO: 'Terreno',
  LOTE: 'Lote',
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
