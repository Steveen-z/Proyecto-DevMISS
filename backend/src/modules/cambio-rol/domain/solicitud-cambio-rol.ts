import { Rol } from '../../../shared/domain/auth-user';
import { BusinessRuleError } from '../../../shared/domain/errors';
import { esDuiValido, esTelefonoValido } from '../../../shared/domain/validators';

export type EstadoSolicitud = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';

export interface SolicitudCambioRol {
  idSolicitud: number;
  fechaSolicitud: Date;
  estado: EstadoSolicitud;
  requisitosPendientes: string | null;
  fechaResolucion: Date | null;
  observaciones: string | null;
}

export interface PerfilParaCambioRol {
  idUsuario: number;
  nombreCompleto: string;
  telefono: string | null;
  rol: Rol;
  idVendedor: number | null;
}

export interface DatosVendedorSolicitados {
  dui: string;
  numeroWhatsapp: string | null;
  /** Teléfono enviado en la solicitud para completar el perfil (null = se conserva el del perfil). */
  telefono?: string | null;
}

export type DecisionSolicitud = 'APROBADA' | 'RECHAZADA';

/** Fila de la cola del administrador: la solicitud con los datos a verificar. */
export interface SolicitudParaAdmin extends SolicitudCambioRol {
  dui: string | null;
  numeroWhatsapp: string | null;
  telefono: string | null;
  usuario: { idUsuario: number; nombreCompleto: string; correo: string; telefono: string | null; rol: Rol };
}

/** Lo mínimo para decidir una solicitud. */
export interface SolicitudParaRevisar {
  idSolicitud: number;
  idUsuario: number;
  estado: EstadoSolicitud;
}

const OBSERVACIONES_MAX = 1000;

/** Valida la decisión del ADMIN: al rechazar, las observaciones son obligatorias (el usuario las recibe). */
export function validarDecisionSolicitud(
  solicitud: SolicitudParaRevisar,
  decision: DecisionSolicitud,
  observacionesEntrada?: string | null,
): { estado: DecisionSolicitud; observaciones: string | null } {
  if (solicitud.estado !== 'PENDIENTE') {
    throw new BusinessRuleError(`La solicitud ya fue ${solicitud.estado === 'APROBADA' ? 'aprobada' : 'rechazada'}`);
  }
  const observaciones = observacionesEntrada?.trim() || null;
  if (observaciones && observaciones.length > OBSERVACIONES_MAX) {
    throw new BusinessRuleError(`Las observaciones no pueden superar ${OBSERVACIONES_MAX} caracteres`);
  }
  if (decision === 'RECHAZADA' && !observaciones) {
    throw new BusinessRuleError('Indica el motivo del rechazo');
  }
  return { estado: decision, observaciones };
}

/** Notificación que recibe el usuario con la decisión. */
export function avisoDecisionSolicitud(decision: DecisionSolicitud, observaciones: string | null) {
  return decision === 'APROBADA'
    ? {
        tipo: 'SOLICITUD_ROL_APROBADA',
        titulo: 'Ya eres vendedor',
        mensaje: `Tu solicitud para vender fue aprobada. Ya puedes publicar tus propiedades.${observaciones ? ` Nota: ${observaciones}` : ''}`,
      }
    : {
        tipo: 'SOLICITUD_ROL_RECHAZADA',
        titulo: 'Tu solicitud para vender fue rechazada',
        mensaje: `Motivo: ${observaciones}. Puedes corregir tus datos y enviar una nueva solicitud.`,
      };
}

/**
 * Requisitos para pasar de cliente a vendedor (P03): perfil completo, teléfono de
 * contacto válido, DUI con formato correcto y número de WhatsApp válido.
 * Devuelve la lista de requisitos pendientes (vacía = cumple).
 */
export function evaluarRequisitosVendedor(
  perfil: Pick<PerfilParaCambioRol, 'nombreCompleto' | 'telefono'>,
  datos: DatosVendedorSolicitados,
): string[] {
  const pendientes: string[] = [];
  if (perfil.nombreCompleto.trim().length < 3) {
    pendientes.push('Completa tu nombre en el perfil');
  }
  if (!esTelefonoValido(perfil.telefono)) {
    pendientes.push('Registra un teléfono de contacto válido en tu perfil');
  }
  if (!esDuiValido(datos.dui)) {
    pendientes.push('Ingresa un DUI con el formato 00000000-0');
  }
  if (datos.numeroWhatsapp === null || datos.numeroWhatsapp.trim() === '') {
    pendientes.push('Registra un número de WhatsApp para que los clientes te contacten');
  } else if (!esTelefonoValido(datos.numeroWhatsapp)) {
    pendientes.push('El número de WhatsApp no tiene un formato válido');
  }
  return pendientes;
}
