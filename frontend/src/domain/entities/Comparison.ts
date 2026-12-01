import type { OperationType, Property, PropertyType } from './Property';

/** Reglas del backend (P12): de 2 a 4 inmuebles, del mismo tipo y la misma operación. */
export const MIN_COMPARAR = 2;
export const MAX_COMPARAR = 4;

/** Un inmueble tal como aparece en la vista lado a lado. */
export interface ComparedProperty {
  id: string;
  titulo: string;
  tipo: PropertyType;
  operacion: OperationType;
  precio: number;
  precioPorM2: number;
  areaM2: number;
  largoM?: number;
  anchoM?: number;
  habitaciones?: number;
  banos?: number;
  areaConstruidaM2?: number;
  tipoTerreno?: string;
  caracteristicas?: string;
  departamento: string;
  municipio: string;
  imagen?: string;
  /** false si ya no está activa (pausada, vendida...). */
  disponible: boolean;
}

/** Id del inmueble que destaca en cada aspecto. */
export interface ComparisonSummary {
  menorPrecio?: string;
  mayorArea?: string;
  menorPrecioPorM2?: string;
  masHabitaciones?: string;
  mayorAreaConstruida?: string;
}

export interface Comparison {
  propiedades: ComparedProperty[];
  resumen: ComparisonSummary | null;
}

/**
 * Si `candidate` puede sumarse a la selección actual; devuelve el motivo si no.
 * La UI lo usa para deshabilitar casillas antes de que el backend responda 422.
 */
export function comparisonBlocker(selected: Property[], candidate: Property): string | null {
  if (selected.some((p) => p.id === candidate.id)) return null;
  if (selected.length >= MAX_COMPARAR) return `Puedes comparar hasta ${MAX_COMPARAR} propiedades`;
  const first = selected[0];
  if (!first) return null;
  if (first.tipo !== candidate.tipo) return 'Solo se comparan propiedades del mismo tipo';
  if ((first.operacion ?? 'VENTA') !== (candidate.operacion ?? 'VENTA')) return 'Solo se comparan propiedades en venta o solo en renta';
  return null;
}
