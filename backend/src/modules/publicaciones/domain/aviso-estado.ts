import { EstadoPublicacion } from './publicacion';

export interface AvisoCambioEstado {
  titulo: string;
  mensaje: string;
}

/**
 * Decide si un cambio de estado hecho por el vendedor se avisa a quienes guardaron la
 * publicación, y con qué texto. Solo se avisan los cambios que le importan al comprador:
 * deja de estar disponible (pausada, vendida, rentada) o vuelve a estarlo.
 */
export function decidirAvisoCambioEstado(
  titulo: string,
  desde: EstadoPublicacion,
  hacia: EstadoPublicacion,
): AvisoCambioEstado | null {
  if (desde === hacia) return null;
  const t = `"${titulo}"`;
  switch (hacia) {
    case 'PAUSADA':
      return desde === 'ACTIVA'
        ? { titulo: 'Una propiedad que guardaste ya no está disponible por ahora', mensaje: `${t} fue pausada por el vendedor.` }
        : null;
    case 'ACTIVA':
      return desde === 'PAUSADA'
        ? { titulo: 'Una propiedad que guardaste volvió a estar disponible', mensaje: `${t} está disponible otra vez.` }
        : null;
    case 'VENDIDA':
      return { titulo: 'Se vendió una propiedad que guardaste', mensaje: `${t} fue marcada como vendida.` };
    case 'RENTADA':
      return { titulo: 'Se rentó una propiedad que guardaste', mensaje: `${t} fue marcada como rentada.` };
    default:
      return null;
  }
}
