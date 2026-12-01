import type { Property } from '@/domain/entities/Property';

/**
 * Datos de la tarjeta en la que se hizo clic. Permiten pintar el detalle al instante
 * (título, precio, foto) mientras llega el detalle completo del backend.
 */
const cache = new Map<string, Property>();
const MAX = 50;

export function rememberProperty(p: Property) {
  cache.delete(p.id);
  cache.set(p.id, p);
  if (cache.size > MAX) cache.delete(cache.keys().next().value as string);
}

export function cachedProperty(id: string | undefined): Property | null {
  return (id && cache.get(id)) || null;
}
