import { Inject, Injectable } from '@nestjs/common';
import { AuthUser } from '../../../shared/domain/auth-user';
import { ConflictError } from '../../../shared/domain/errors';
import { decidirAvisoCambioEstado } from '../domain/aviso-estado';
import { EstadoPublicacion } from '../domain/publicacion';
import { PUBLICACION_REPOSITORY, PublicacionRepository } from '../domain/publicacion.repository';
import { AccionEstado, calcularNuevoEstado } from '../domain/publicacion.rules';
import { cargarPublicacionPropia } from './acceso';

/** P09 (acciones pausar, reactivar, marcar como vendida o rentada). Avisa a quienes la guardaron. */
@Injectable()
export class CambiarEstadoUseCase {
  constructor(@Inject(PUBLICACION_REPOSITORY) private readonly repo: PublicacionRepository) {}

  async execute(input: {
    user: AuthUser;
    idPublicacion: number;
    accion: AccionEstado;
  }): Promise<{ idPublicacion: number; estado: EstadoPublicacion; clientesNotificados: number }> {
    const publicacion = await cargarPublicacionPropia(this.repo, input.idPublicacion, input.user);

    const nuevoEstado = calcularNuevoEstado(input.accion, {
      estado: publicacion.estado,
      tipoOperacion: publicacion.tipoOperacion,
      totalFotografias: publicacion.fotografias.length,
    });

    const texto = decidirAvisoCambioEstado(publicacion.titulo, publicacion.estado, nuevoEstado);
    const { aplicado, avisosCreados } = await this.repo.cambiarEstado(
      publicacion.idPublicacion,
      publicacion.estado,
      nuevoEstado,
      texto ? { excluirIdUsuario: input.user.idUsuario, tipo: 'CAMBIO_ESTADO', ...texto } : undefined,
    );
    if (!aplicado) {
      throw new ConflictError('La publicación cambió de estado mientras tanto; recarga e inténtalo de nuevo');
    }
    return { idPublicacion: publicacion.idPublicacion, estado: nuevoEstado, clientesNotificados: avisosCreados };
  }
}
