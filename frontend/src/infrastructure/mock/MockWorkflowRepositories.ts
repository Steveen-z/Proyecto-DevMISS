import type { ModerationStatus, Property } from '@/domain/entities/Property';
import type { User, UserStatus } from '@/domain/entities/User';
import type {
  AuditEntry,
  DocumentStatus,
  Inquiry,
  LegalDocument,
  RoleChangeInput,
  RoleChangeRequest,
} from '@/domain/entities/Workflow';
import type {
  AdminRepository,
  InquiryRepository,
  RoleRequestRepository,
} from '@/domain/repositories/WorkflowRepositories';
import { db, delay, log, newId, requireUser, save, stripPassword } from './MockDb';

const byDateDesc = <T extends { creadoEn?: string; subidoEn?: string; fecha?: string }>(a: T, b: T) =>
  String(b.creadoEn ?? b.subidoEn ?? b.fecha).localeCompare(String(a.creadoEn ?? a.subidoEn ?? a.fecha));

export class MockInquiryRepository implements InquiryRepository {
  async send(propiedadId: string, mensaje: string): Promise<Inquiry> {
    await delay();
    const u = requireUser('CLIENTE');
    const p = db().properties.find((x) => x.id === propiedadId);
    if (!p) throw new Error('La propiedad no existe.');
    const inquiry: Inquiry = {
      id: newId('c'),
      propiedadId,
      propiedadTitulo: p.titulo,
      clienteId: u.id,
      clienteNombre: u.nombreCompleto,
      clienteEmail: u.email,
      vendedorId: p.vendedorId,
      mensaje,
      estado: 'PENDIENTE',
      creadoEn: new Date().toISOString(),
    };
    db().inquiries.unshift(inquiry);
    log('CONSULTA_ENVIADA', p.titulo);
    save();
    return inquiry;
  }

  async mine(): Promise<Inquiry[]> {
    await delay(150);
    const u = requireUser('CLIENTE');
    return db().inquiries.filter((i) => i.clienteId === u.id).sort(byDateDesc);
  }

  async received(): Promise<Inquiry[]> {
    await delay(150);
    const u = requireUser('VENDEDOR');
    return db().inquiries.filter((i) => i.vendedorId === u.id).sort(byDateDesc);
  }

  async reply(id: string, respuesta: string): Promise<Inquiry> {
    await delay();
    const u = requireUser('VENDEDOR');
    const i = db().inquiries.find((x) => x.id === id && x.vendedorId === u.id);
    if (!i) throw new Error('No se encontró la consulta.');
    i.respuesta = respuesta;
    i.estado = 'RESPONDIDA';
    log('CONSULTA_RESPONDIDA', i.propiedadTitulo);
    save();
    return i;
  }
}

export class MockRoleRequestRepository implements RoleRequestRepository {
  async create(input: RoleChangeInput): Promise<RoleChangeRequest> {
    await delay();
    const u = requireUser('CLIENTE');
    if (db().requests.some((r) => r.usuarioId === u.id && r.estado === 'PENDIENTE'))
      throw new Error('Ya tienes una solicitud en revisión.');
    const req: RoleChangeRequest = {
      id: newId('s'),
      usuarioId: u.id,
      usuarioNombre: u.nombreCompleto,
      usuarioEmail: u.email,
      nombreComercial: u.nombreCompleto,
      telefono: input.telefono,
      motivo: `DUI ${input.dui}`,
      estado: 'PENDIENTE',
      creadoEn: new Date().toISOString(),
    };
    db().requests.unshift(req);
    log('SOLICITUD_ROL_CREADA', 'Solicita rol VENDEDOR');
    save();
    return req;
  }

  async mine(): Promise<RoleChangeRequest[]> {
    await delay(150);
    const u = requireUser();
    return db().requests.filter((r) => r.usuarioId === u.id).sort(byDateDesc);
  }
}

export class MockAdminRepository implements AdminRepository {
  async listPublications(moderacion?: ModerationStatus): Promise<Property[]> {
    await delay(150);
    requireUser('ADMIN');
    return db()
      .properties.filter((p) => !moderacion || p.moderacion === moderacion)
      .sort(byDateDesc);
  }

  async moderate(id: string, decision: 'APROBADA' | 'RECHAZADA', motivo?: string): Promise<void> {
    await delay();
    requireUser('ADMIN');
    const p = db().properties.find((x) => x.id === id);
    if (!p) throw new Error('Publicación no encontrada.');
    p.moderacion = decision;
    p.motivoRechazo = decision === 'RECHAZADA' ? motivo : undefined;
    log(decision === 'APROBADA' ? 'PUBLICACION_APROBADA' : 'PUBLICACION_RECHAZADA', `${p.titulo} (${p.codigo})`);
    save();
  }

  async listUsers(): Promise<User[]> {
    await delay(150);
    requireUser('ADMIN');
    return db().users.map(stripPassword);
  }

  async setUserStatus(id: string, estado: UserStatus): Promise<void> {
    await delay();
    const admin = requireUser('ADMIN');
    if (admin.id === id) throw new Error('No puedes suspender tu propia cuenta.');
    const u = db().users.find((x) => x.id === id);
    if (!u) throw new Error('Usuario no encontrado.');
    u.estado = estado;
    log(estado === 'SUSPENDIDO' ? 'USUARIO_SUSPENDIDO' : 'USUARIO_REACTIVADO', u.email);
    save();
  }

  async listDocuments(): Promise<LegalDocument[]> {
    await delay(150);
    requireUser('ADMIN');
    return [...db().documents].sort(byDateDesc);
  }

  documentFileUrl(): string {
    return '/images/documento-ejemplo.svg';
  }

  async reviewDocument(id: string, decision: Exclude<DocumentStatus, 'PENDIENTE'>, comentario?: string) {
    await delay();
    requireUser('ADMIN');
    const d = db().documents.find((x) => x.id === id);
    if (!d) throw new Error('Documento no encontrado.');
    d.estado = decision;
    d.comentario = comentario;
    log(decision === 'APROBADO' ? 'DOCUMENTO_APROBADO' : 'DOCUMENTO_RECHAZADO', `${d.tipo} · ${d.propiedadTitulo}`);
    save();
  }

  async listRoleRequests(): Promise<RoleChangeRequest[]> {
    await delay(150);
    requireUser('ADMIN');
    return [...db().requests].sort(byDateDesc);
  }

  async resolveRoleRequest(id: string, decision: 'APROBADA' | 'RECHAZADA', comentario?: string) {
    await delay();
    requireUser('ADMIN');
    const r = db().requests.find((x) => x.id === id);
    if (!r) throw new Error('Solicitud no encontrada.');
    r.estado = decision;
    r.comentario = comentario;
    // Igual que el backend: al aprobar, el usuario pasa a VENDEDOR.
    if (decision === 'APROBADA') {
      const u = db().users.find((x) => x.id === r.usuarioId);
      if (u) u.rol = 'VENDEDOR';
    }
    log(decision === 'APROBADA' ? 'SOLICITUD_ROL_APROBADA' : 'SOLICITUD_ROL_RECHAZADA', r.usuarioEmail);
    save();
  }

  async listAudit(): Promise<AuditEntry[]> {
    await delay(150);
    requireUser('ADMIN');
    return [...db().audit];
  }
}
