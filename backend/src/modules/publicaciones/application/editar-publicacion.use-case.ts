import { Inject, Injectable } from '@nestjs/common';
import { AuthUser } from '../../../shared/domain/auth-user';
import { BusinessRuleError } from '../../../shared/domain/errors';
import { Publicacion } from '../domain/publicacion';
import { PUBLICACION_REPOSITORY, PublicacionRepository } from '../domain/publicacion.repository';
import { puedeEditarse } from '../domain/publicacion.rules';
import { cargarPublicacionPropia } from './acceso';

export interface EditarPublicacionInput {
  user: AuthUser;
  idPublicacion: number;
  titulo?: string;
  descripcion?: string;
}

/**
 * P09 (acción "editar"): solo título y descripción.
 * - El precio tiene su propio flujo (P11) porque queda en el historial y puede notificar bajas.
 * - Las fotos se gestionan en /fotografias.
 * - La ubicación, el tipo de inmueble, las medidas y los datos de casa NO se editan:
 *   cambiarían lo que el administrador aprobó y lo que ya comparan los compradores.
 */
@Injectable()
export class EditarPublicacionUseCase {
  constructor(@Inject(PUBLICACION_REPOSITORY) private readonly repo: PublicacionRepository) {}

  async execute(input: EditarPublicacionInput): Promise<Publicacion> {
    const actual = await cargarPublicacionPropia(this.repo, input.idPublicacion, input.user);

    if (!puedeEditarse(actual.estado)) {
      throw new BusinessRuleError('Una publicación vendida, rentada o rechazada ya no se puede editar');
    }
    const titulo = input.titulo?.trim();
    const descripcion = input.descripcion?.trim();
    if (titulo === undefined && descripcion === undefined) {
      throw new BusinessRuleError('Indica el título o la descripción a cambiar');
    }

    return this.repo.actualizar(input.idPublicacion, { titulo, descripcion });
  }
}
