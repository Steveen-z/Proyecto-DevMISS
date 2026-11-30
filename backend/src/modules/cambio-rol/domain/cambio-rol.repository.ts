import { NuevaAuditoria } from '../../../shared/domain/auditoria';
import {
  DatosVendedorSolicitados,
  DecisionSolicitud,
  EstadoSolicitud,
  PerfilParaCambioRol,
  SolicitudCambioRol,
  SolicitudParaAdmin,
  SolicitudParaRevisar,
} from './solicitud-cambio-rol';

export const CAMBIO_ROL_REPOSITORY = Symbol('CAMBIO_ROL_REPOSITORY');

export interface AvisoAlUsuario {
  idUsuario: number;
  tipo: string;
  titulo: string;
  mensaje: string;
}

export interface CambioRolRepository {
  obtenerPerfil(idUsuario: number): Promise<PerfilParaCambioRol | null>;
  /** El DUI ya pertenece a un vendedor o está en otra solicitud PENDIENTE. */
  duiEnUso(dui: string, idUsuarioExcluido: number): Promise<boolean>;
  tieneSolicitudPendiente(idUsuario: number): Promise<boolean>;
  /** Guarda la solicitud PENDIENTE con los datos del futuro vendedor (ConflictError si ya hay una). */
  crearPendiente(idUsuario: number, datos: DatosVendedorSolicitados): Promise<SolicitudCambioRol>;
  /** Registra una solicitud RECHAZADA con los requisitos que faltaban (trazabilidad de P03). */
  registrarRechazo(idUsuario: number, requisitosPendientes: string[]): Promise<void>;
  listarSolicitudes(idUsuario: number): Promise<SolicitudCambioRol[]>;

  // ---- Revisión del ADMIN
  listarParaAdmin(
    filtro: { estado?: EstadoSolicitud },
    paginacion: { page: number; limit: number },
  ): Promise<{ items: SolicitudParaAdmin[]; total: number }>;
  buscarParaRevisar(idSolicitud: number): Promise<SolicitudParaRevisar | null>;
  /**
   * En una transacción: UPDATE condicional (sólo si sigue PENDIENTE); si se aprueba,
   * crea el perfil de vendedor y cambia usuarios.rol a VENDEDOR; avisa al usuario y audita.
   */
  resolver(
    idSolicitud: number,
    decision: { estado: DecisionSolicitud; observaciones: string | null; idRevisor: number },
    aviso: AvisoAlUsuario,
    auditoria: NuevaAuditoria,
  ): Promise<'OK' | 'CONFLICTO' | 'NO_EXISTE'>;
}
