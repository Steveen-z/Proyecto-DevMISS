import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../shared/infrastructure/http/pagination-query.dto';

const recortar = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/**
 * El formato de cada dato lo evalúa el dominio (SolicitudCambioRol), para que
 * P03 responda 422 con la lista completa de `requisitosPendientes` en lugar de
 * un 400 por el primer campo inválido.
 */
export class SolicitarCambioRolDto {
  /** Formato 00000000-0 */
  @IsOptional()
  @Transform(recortar)
  @IsString()
  @MaxLength(20)
  dui?: string;

  /** Si se omite se usa el teléfono del perfil (o el enviado en `telefono`). */
  @IsOptional()
  @Transform(recortar)
  @IsString()
  @MaxLength(25)
  numeroWhatsapp?: string;

  /** Teléfono de contacto; completa el perfil si el cliente se registró sin él. */
  @IsOptional()
  @Transform(recortar)
  @IsString()
  @MaxLength(25)
  telefono?: string;
}

const ESTADOS = ['PENDIENTE', 'APROBADA', 'RECHAZADA'] as const;

export class SolicitudesAdminQueryDto extends PaginationQueryDto {
  /** Por defecto, la cola de PENDIENTE. */
  @IsOptional()
  @IsIn(ESTADOS)
  estado: (typeof ESTADOS)[number] = 'PENDIENTE';
}

export class ResolverSolicitudDto {
  @IsIn(['APROBADA', 'RECHAZADA'])
  estado!: 'APROBADA' | 'RECHAZADA';

  /** Obligatorias al rechazar (422 si faltan); el usuario las recibe en una notificación. */
  @IsOptional()
  @Transform(recortar)
  @IsString()
  @MaxLength(1000)
  observaciones?: string;
}
