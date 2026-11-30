import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { NuevaAuditoria } from '../../../shared/domain/auditoria';
import { Rol } from '../../../shared/domain/auth-user';
import { ConflictError } from '../../../shared/domain/errors';
import { escribirAuditoria } from '../../../shared/infrastructure/prisma/auditoria-writer';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { big, esViolacionUnica, num } from '../../../shared/infrastructure/prisma/prisma-helpers';
import { AvisoAlUsuario, CambioRolRepository } from '../domain/cambio-rol.repository';
import {
  DatosVendedorSolicitados,
  DecisionSolicitud,
  EstadoSolicitud,
  PerfilParaCambioRol,
  SolicitudCambioRol,
  SolicitudParaAdmin,
  SolicitudParaRevisar,
} from '../domain/solicitud-cambio-rol';

type FilaSolicitud = Prisma.SolicitudCambioRolGetPayload<object>;

const aSolicitud = (r: FilaSolicitud): SolicitudCambioRol => ({
  idSolicitud: num(r.id),
  fechaSolicitud: r.fechaSolicitud,
  estado: r.estado as EstadoSolicitud,
  requisitosPendientes: r.requisitosPendientes,
  fechaResolucion: r.fechaResolucion,
  observaciones: r.observaciones,
});

@Injectable()
export class PrismaCambioRolRepository implements CambioRolRepository {
  constructor(private readonly prisma: PrismaService) {}

  async obtenerPerfil(idUsuario: number): Promise<PerfilParaCambioRol | null> {
    const row = await this.prisma.usuario.findUnique({
      where: { id: big(idUsuario) },
      include: { vendedor: true },
    });
    if (!row) return null;
    return {
      idUsuario: num(row.id),
      nombreCompleto: row.nombreCompleto,
      telefono: row.telefono,
      rol: row.rol as Rol,
      idVendedor: row.vendedor ? num(row.vendedor.id) : null,
    };
  }

  async duiEnUso(dui: string, idUsuarioExcluido: number): Promise<boolean> {
    const [vendedores, pendientes] = await Promise.all([
      this.prisma.vendedor.count({ where: { dui } }),
      this.prisma.solicitudCambioRol.count({
        where: { dui, estado: 'PENDIENTE', idUsuario: { not: big(idUsuarioExcluido) } },
      }),
    ]);
    return vendedores + pendientes > 0;
  }

  async tieneSolicitudPendiente(idUsuario: number): Promise<boolean> {
    return (await this.prisma.solicitudCambioRol.count({ where: { idUsuario: big(idUsuario), estado: 'PENDIENTE' } })) > 0;
  }

  async crearPendiente(idUsuario: number, datos: DatosVendedorSolicitados): Promise<SolicitudCambioRol> {
    try {
      const row = await this.prisma.solicitudCambioRol.create({
        data: {
          idUsuario: big(idUsuario),
          estado: 'PENDIENTE',
          dui: datos.dui,
          numeroWhatsapp: datos.numeroWhatsapp,
          telefono: datos.telefono ?? null,
        },
      });
      return aSolicitud(row);
    } catch (error) {
      // uq_solicitudes_pendiente_usuario: dos envíos simultáneos del mismo usuario.
      if (esViolacionUnica(error)) {
        throw new ConflictError('Ya tienes una solicitud en revisión; espera la respuesta del administrador');
      }
      throw error;
    }
  }

  async registrarRechazo(idUsuario: number, requisitosPendientes: string[]): Promise<void> {
    await this.prisma.solicitudCambioRol.create({
      data: {
        idUsuario: big(idUsuario),
        estado: 'RECHAZADA',
        fechaResolucion: new Date(),
        requisitosPendientes: requisitosPendientes.join('; '),
      },
    });
  }

  async listarSolicitudes(idUsuario: number): Promise<SolicitudCambioRol[]> {
    const rows = await this.prisma.solicitudCambioRol.findMany({
      where: { idUsuario: big(idUsuario) },
      orderBy: { fechaSolicitud: 'desc' },
    });
    return rows.map(aSolicitud);
  }

  async listarParaAdmin(
    filtro: { estado?: EstadoSolicitud },
    { page, limit }: { page: number; limit: number },
  ): Promise<{ items: SolicitudParaAdmin[]; total: number }> {
    // Los rechazos automáticos (datos incompletos) no tienen DUI: no son parte de la cola del admin.
    const where: Prisma.SolicitudCambioRolWhereInput = {
      dui: { not: null },
      ...(filtro.estado ? { estado: filtro.estado } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.solicitudCambioRol.findMany({
        where,
        include: { usuario: true },
        // La cola de pendientes se atiende en orden de llegada.
        orderBy: [{ fechaSolicitud: filtro.estado === 'PENDIENTE' ? 'asc' : 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.solicitudCambioRol.count({ where }),
    ]);
    return {
      total,
      items: rows.map((r) => ({
        ...aSolicitud(r),
        dui: r.dui,
        numeroWhatsapp: r.numeroWhatsapp,
        telefono: r.telefono,
        usuario: {
          idUsuario: num(r.usuario.id),
          nombreCompleto: r.usuario.nombreCompleto,
          correo: r.usuario.correo,
          telefono: r.usuario.telefono,
          rol: r.usuario.rol as Rol,
        },
      })),
    };
  }

  async buscarParaRevisar(idSolicitud: number): Promise<SolicitudParaRevisar | null> {
    const r = await this.prisma.solicitudCambioRol.findUnique({ where: { id: big(idSolicitud) } });
    return r ? { idSolicitud: num(r.id), idUsuario: num(r.idUsuario), estado: r.estado as EstadoSolicitud } : null;
  }

  async resolver(
    idSolicitud: number,
    decision: { estado: DecisionSolicitud; observaciones: string | null; idRevisor: number },
    aviso: AvisoAlUsuario,
    auditoria: NuevaAuditoria,
  ): Promise<'OK' | 'CONFLICTO' | 'NO_EXISTE'> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // UPDATE condicional: si otro admin la resolvió entre la lectura y aquí, no se pisa.
        const { count } = await tx.solicitudCambioRol.updateMany({
          where: { id: big(idSolicitud), estado: 'PENDIENTE' },
          data: {
            estado: decision.estado,
            observaciones: decision.observaciones,
            fechaResolucion: new Date(),
            idRevisor: big(decision.idRevisor),
          },
        });
        if (count === 0) {
          const existe = await tx.solicitudCambioRol.count({ where: { id: big(idSolicitud) } });
          return existe ? 'CONFLICTO' : 'NO_EXISTE';
        }

        if (decision.estado === 'APROBADA') {
          const solicitud = await tx.solicitudCambioRol.findUniqueOrThrow({
            where: { id: big(idSolicitud) },
            include: { usuario: { include: { vendedor: true } } },
          });
          const usuario = solicitud.usuario;
          if (usuario.rol !== 'CLIENTE' || usuario.vendedor) {
            throw new ConflictError('El usuario ya no es cliente; no se puede aprobar la solicitud');
          }
          if (!solicitud.dui) throw new ConflictError('La solicitud no tiene DUI; recházala');
          await tx.vendedor.create({
            data: { idUsuario: usuario.id, dui: solicitud.dui, numeroWhatsapp: solicitud.numeroWhatsapp },
          });
          await tx.usuario.update({
            where: { id: usuario.id },
            data: { rol: 'VENDEDOR', ...(solicitud.telefono ? { telefono: solicitud.telefono } : {}) },
          });
        }

        await tx.notificacion.create({
          data: { idUsuario: big(aviso.idUsuario), tipo: aviso.tipo, titulo: aviso.titulo, mensaje: aviso.mensaje },
        });
        await escribirAuditoria(tx, auditoria);
        return 'OK' as const;
      });
    } catch (error) {
      if (esViolacionUnica(error)) {
        throw new ConflictError('El DUI ya está registrado en otra cuenta; rechaza la solicitud');
      }
      throw error;
    }
  }
}
