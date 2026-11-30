/**
 * Entidades de los flujos entre roles:
 *  - Consulta: CLIENTE -> VENDEDOR (sobre una propiedad)
 *  - Solicitud de cambio de rol: CLIENTE -> ADMIN
 *  - Documento legal: VENDEDOR -> ADMIN (verificación)
 *  - Auditoría: registro de acciones (sólo ADMIN)
 */

export type InquiryStatus = 'PENDIENTE' | 'RESPONDIDA';

export interface Inquiry {
  id: string;
  propiedadId: string;
  propiedadTitulo: string;
  clienteId: string;
  clienteNombre: string;
  clienteEmail?: string;
  vendedorId?: string;
  mensaje: string;
  respuesta?: string;
  estado: InquiryStatus;
  creadoEn: string;
}

export type RequestStatus = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';

export interface RoleChangeRequest {
  id: string;
  usuarioId: string;
  usuarioNombre: string;
  usuarioEmail?: string;
  nombreComercial: string;
  telefono: string;
  motivo: string;
  estado: RequestStatus;
  comentario?: string;
  /** Datos que el ADMIN verifica antes de aprobar. */
  dui?: string;
  numeroWhatsapp?: string;
  /** Requisitos que faltaban cuando el backend rechazó la solicitud. */
  requisitosPendientes?: string;
  creadoEn: string;
}

/**
 * Datos que pide el backend (POST /cambio-rol/solicitudes). Si cumplen los
 * requisitos la solicitud queda PENDIENTE hasta que el ADMIN la aprueba.
 */
export interface RoleChangeInput {
  /** Formato 00000000-0 */
  dui: string;
  telefono: string;
  numeroWhatsapp?: string;
}

export type DocumentStatus = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';

export interface LegalDocument {
  id: string;
  propiedadId: string;
  propiedadTitulo: string;
  vendedorNombre?: string;
  tipo: string;
  nombreArchivo: string;
  url?: string;
  estado: DocumentStatus;
  comentario?: string;
  subidoEn: string;
}

export interface AuditEntry {
  id: string;
  fecha: string;
  usuario: string;
  accion: string;
  detalle?: string;
}

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  PENDIENTE: 'Pendiente',
  APROBADA: 'Aprobada',
  RECHAZADA: 'Rechazada',
};

export const DOCUMENT_STATUS_LABEL: Record<DocumentStatus, string> = {
  PENDIENTE: 'Pendiente',
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
};
