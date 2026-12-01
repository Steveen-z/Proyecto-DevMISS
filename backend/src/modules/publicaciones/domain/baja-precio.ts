import { EstadoPublicacion } from './publicacion';

export interface AvisoCambioPrecio {
  tipo: 'BAJA_PRECIO' | 'SUBIDA_PRECIO';
  titulo: string;
  mensaje: string;
}

const dinero = (valor: number) =>
  `$${valor.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * P11 - Decide si un cambio de precio genera aviso a quienes guardaron la publicación.
 * Bajas y subidas avisan, pero solo en una publicación ACTIVA (visible para los compradores).
 * Se evalúa con el precio y el estado leídos bajo bloqueo, dentro de la transacción.
 */
export function decidirAvisoCambioPrecio(datos: {
  titulo: string;
  estado: EstadoPublicacion;
  precioAnterior: number;
  precioNuevo: number;
}): AvisoCambioPrecio | null {
  if (datos.estado !== 'ACTIVA') return null;
  const antes = Math.round(datos.precioAnterior * 100);
  const ahora = Math.round(datos.precioNuevo * 100);
  if (antes === ahora) return null;
  const cambio = `"${datos.titulo}" pasó de ${dinero(datos.precioAnterior)} a ${dinero(datos.precioNuevo)}.`;
  return ahora < antes
    ? { tipo: 'BAJA_PRECIO', titulo: 'Bajó el precio de un inmueble que guardaste', mensaje: cambio }
    : { tipo: 'SUBIDA_PRECIO', titulo: 'Subió el precio de un inmueble que guardaste', mensaje: cambio };
}
