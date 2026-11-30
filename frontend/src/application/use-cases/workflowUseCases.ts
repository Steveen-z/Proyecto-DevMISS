import type { ModerationStatus } from '@/domain/entities/Property';
import type { UserStatus } from '@/domain/entities/User';
import type { RoleChangeInput } from '@/domain/entities/Workflow';
import type {
  AdminRepository,
  InquiryRepository,
  RoleRequestRepository,
} from '@/domain/repositories/WorkflowRepositories';
import { ValidationError } from './propertyUseCases';

/* ---------- CLIENTE ---------- */

export class SendInquiry {
  constructor(private readonly repo: InquiryRepository) {}
  execute(propiedadId: string, mensaje: string) {
    const text = mensaje.trim();
    if (text.length < 10) throw new ValidationError({ mensaje: 'Escribe un mensaje de al menos 10 caracteres.' });
    if (text.length > 1000) throw new ValidationError({ mensaje: 'El mensaje no debe superar 1000 caracteres.' });
    return this.repo.send(propiedadId, text);
  }
}

export class GetMyInquiries {
  constructor(private readonly repo: InquiryRepository) {}
  execute() {
    return this.repo.mine();
  }
}

export class RequestSellerRole {
  constructor(private readonly repo: RoleRequestRepository) {}
  execute(input: RoleChangeInput) {
    const errors: Record<string, string> = {};
    const dui = input.dui.trim();
    const telefono = input.telefono.trim();
    const numeroWhatsapp = input.numeroWhatsapp?.trim();
    if (!/^\d{8}-\d$/.test(dui)) errors.dui = 'El DUI debe tener el formato 00000000-0.';
    if (!/^\+?[\d\s\-().]{8,20}$/.test(telefono)) errors.telefono = 'Ingresa un teléfono válido (ej. 7000-0000).';
    if (numeroWhatsapp && !/^\+?[\d\s\-().]{8,20}$/.test(numeroWhatsapp))
      errors.numeroWhatsapp = 'Ingresa un número de WhatsApp válido.';
    if (Object.keys(errors).length) throw new ValidationError(errors);
    return this.repo.create({ dui, telefono, numeroWhatsapp: numeroWhatsapp || undefined });
  }
}

export class GetMyRoleRequests {
  constructor(private readonly repo: RoleRequestRepository) {}
  execute() {
    return this.repo.mine();
  }
}

/* ---------- VENDEDOR ---------- */

export class GetReceivedInquiries {
  constructor(private readonly repo: InquiryRepository) {}
  execute() {
    return this.repo.received();
  }
}

export class ReplyInquiry {
  constructor(private readonly repo: InquiryRepository) {}
  execute(id: string, respuesta: string) {
    if (respuesta.trim().length < 5) throw new ValidationError({ respuesta: 'Escribe una respuesta.' });
    return this.repo.reply(id, respuesta.trim());
  }
}

/* ---------- ADMIN ---------- */

/** Agrupa los casos de uso del administrador y valida las decisiones. */
export class AdminUseCases {
  constructor(private readonly repo: AdminRepository) {}

  listPublications(moderacion?: ModerationStatus) {
    return this.repo.listPublications(moderacion);
  }

  moderate(id: string, decision: 'APROBADA' | 'RECHAZADA', motivo?: string) {
    if (decision === 'RECHAZADA' && !motivo?.trim())
      throw new ValidationError({ motivo: 'Indica el motivo del rechazo para el vendedor.' });
    return this.repo.moderate(id, decision, motivo?.trim());
  }

  listUsers() {
    return this.repo.listUsers();
  }

  setUserStatus(id: string, estado: UserStatus) {
    return this.repo.setUserStatus(id, estado);
  }

  listDocuments() {
    return this.repo.listDocuments();
  }

  documentFileUrl(id: string) {
    return this.repo.documentFileUrl(id);
  }

  reviewDocument(id: string, decision: 'APROBADO' | 'RECHAZADO', comentario?: string) {
    if (decision === 'RECHAZADO' && !comentario?.trim())
      throw new ValidationError({ comentario: 'Indica qué debe corregir el vendedor.' });
    return this.repo.reviewDocument(id, decision, comentario?.trim());
  }

  listRoleRequests() {
    return this.repo.listRoleRequests();
  }

  resolveRoleRequest(id: string, decision: 'APROBADA' | 'RECHAZADA', comentario?: string) {
    return this.repo.resolveRoleRequest(id, decision, comentario?.trim());
  }

  listAudit() {
    return this.repo.listAudit();
  }
}
