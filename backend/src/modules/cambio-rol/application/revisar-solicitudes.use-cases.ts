import { Inject, Injectable, Logger } from '@nestjs/common';
import { AuthUser } from '../../../shared/domain/auth-user';
import { ConflictError, NotFoundError } from '../../../shared/domain/errors';
import { Pagina, crearPagina } from '../../../shared/domain/pagination';
import { CAMBIO_ROL_REPOSITORY, CambioRolRepository } from '../domain/cambio-rol.repository';
import {
  DecisionSolicitud,
  EstadoSolicitud,
  SolicitudParaAdmin,
  avisoDecisionSolicitud,
  validarDecisionSolicitud,
} from '../domain/solicitud-cambio-rol';

/** ADMIN: cola de solicitudes de cambio de rol (por defecto, las PENDIENTE). */
@Injectable()
export class ListarSolicitudesAdminUseCase {
  constructor(@Inject(CAMBIO_ROL_REPOSITORY) private readonly repo: CambioRolRepository) {}

  async execute(input: { estado?: EstadoSolicitud; page: number; limit: number }): Promise<Pagina<SolicitudParaAdmin>> {
    const { page, limit, estado } = input;
    const { items, total } = await this.repo.listarParaAdmin({ estado }, { page, limit });
    return crearPagina(items, total, page, limit);
  }
}

/** ADMIN aprueba (el usuario pasa a VENDEDOR) o rechaza con motivo; el usuario recibe un aviso. */
@Injectable()
export class ResolverSolicitudUseCase {
  private readonly logger = new Logger('CambioRol');

  constructor(@Inject(CAMBIO_ROL_REPOSITORY) private readonly repo: CambioRolRepository) {}

  async execute(input: {
    actor: AuthUser;
    idSolicitud: number;
    estado: DecisionSolicitud;
    observaciones?: string;
  }): Promise<{ idSolicitud: number; estado: DecisionSolicitud; observaciones: string | null }> {
    const solicitud = await this.repo.buscarParaRevisar(input.idSolicitud);
    if (!solicitud) throw new NotFoundError('La solicitud no existe');
    const decision = validarDecisionSolicitud(solicitud, input.estado, input.observaciones);

    const resultado = await this.repo.resolver(
      solicitud.idSolicitud,
      { ...decision, idRevisor: input.actor.idUsuario },
      { idUsuario: solicitud.idUsuario, ...avisoDecisionSolicitud(decision.estado, decision.observaciones) },
      {
        idActor: input.actor.idUsuario,
        accion: decision.estado === 'APROBADA' ? 'SOLICITUD_APROBADA' : 'SOLICITUD_RECHAZADA',
        entidad: 'SOLICITUD',
        idEntidad: solicitud.idSolicitud,
        detalle: { idUsuario: solicitud.idUsuario, observaciones: decision.observaciones },
      },
    );
    if (resultado === 'NO_EXISTE') throw new NotFoundError('La solicitud no existe');
    if (resultado === 'CONFLICTO') {
      throw new ConflictError('La solicitud ya fue resuelta por otro administrador; recarga la lista');
    }

    this.logger.log(
      JSON.stringify({
        evento: decision.estado === 'APROBADA' ? 'solicitud_rol_aprobada' : 'solicitud_rol_rechazada',
        actor: input.actor.idUsuario,
        solicitud: solicitud.idSolicitud,
        usuario: solicitud.idUsuario,
      }),
    );
    return { idSolicitud: solicitud.idSolicitud, ...decision };
  }
}
