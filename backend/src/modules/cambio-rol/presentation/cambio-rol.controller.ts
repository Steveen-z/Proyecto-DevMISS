import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser } from '../../../shared/domain/auth-user';
import { ParseIdPipe } from '../../../shared/infrastructure/http/parse-id.pipe';
import { CurrentUser, Roles } from '../../../shared/infrastructure/security/decorators';
import { JwtAuthGuard } from '../../../shared/infrastructure/security/jwt-auth.guard';
import { RolesGuard } from '../../../shared/infrastructure/security/roles.guard';
import { ListarSolicitudesUseCase } from '../application/listar-solicitudes.use-case';
import { ListarSolicitudesAdminUseCase, ResolverSolicitudUseCase } from '../application/revisar-solicitudes.use-cases';
import { SolicitarCambioRolUseCase } from '../application/solicitar-cambio-rol.use-case';
import { ResolverSolicitudDto, SolicitarCambioRolDto, SolicitudesAdminQueryDto } from './cambio-rol.dto';

@ApiTags('Cambio de rol')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('cambio-rol')
export class CambioRolController {
  constructor(
    private readonly solicitarCambio: SolicitarCambioRolUseCase,
    private readonly listarSolicitudes: ListarSolicitudesUseCase,
  ) {}

  /**
   * P03 - Si cumple los requisitos la solicitud queda PENDIENTE hasta que un ADMIN
   * la apruebe; el rol NO cambia aquí. Si no los cumple, responde 422 con
   * `details.requisitosPendientes`; si ya hay una en revisión, 409.
   */
  @Post('solicitudes')
  @Roles('CLIENTE')
  solicitar(@CurrentUser() user: AuthUser, @Body() dto: SolicitarCambioRolDto) {
    return this.solicitarCambio.execute({ idUsuario: user.idUsuario, ...dto });
  }

  @Get('solicitudes')
  misSolicitudes(@CurrentUser() user: AuthUser) {
    return this.listarSolicitudes.execute(user.idUsuario);
  }
}

@ApiTags('Administración')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/solicitudes-rol')
export class AdminSolicitudesRolController {
  constructor(
    private readonly listar: ListarSolicitudesAdminUseCase,
    private readonly resolverSolicitud: ResolverSolicitudUseCase,
  ) {}

  /** Cola de solicitudes (por defecto PENDIENTE) con el DUI y los datos de contacto a verificar. */
  @Get()
  solicitudes(@Query() q: SolicitudesAdminQueryDto) {
    return this.listar.execute(q);
  }

  /** Aprobar (el usuario pasa a VENDEDOR) o rechazar con observaciones. */
  @Patch(':id')
  resolver(@Param('id', ParseIdPipe) id: number, @Body() dto: ResolverSolicitudDto, @CurrentUser() actor: AuthUser) {
    return this.resolverSolicitud.execute({ actor, idSolicitud: id, estado: dto.estado, observaciones: dto.observaciones });
  }
}
