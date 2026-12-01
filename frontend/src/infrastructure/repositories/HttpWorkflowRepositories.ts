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
import { apiRequest, buildUrl } from '../http/apiClient';
import { endpoints, MAX_LIMIT } from '../http/endpoints';
import { mapList, toAudit, toDocument, toPropertyList, toRoleRequest, toUserList } from '../http/mappers';

/**
 * El backend no tiene módulo de consultas: el contacto con el vendedor es por
 * WhatsApp (GET /publicaciones/:id/whatsapp). Las listas quedan vacías y
 * enviar o responder avisa que la función no está disponible.
 */
export class HttpInquiryRepository implements InquiryRepository {
  async send(): Promise<Inquiry> {
    throw new Error('Las consultas no están disponibles. Contacta al vendedor por WhatsApp desde la publicación.');
  }

  async mine(): Promise<Inquiry[]> {
    return [];
  }

  async received(): Promise<Inquiry[]> {
    return [];
  }

  async reply(): Promise<Inquiry> {
    throw new Error('Las consultas no están disponibles en el backend.');
  }
}

/** Si cumple los requisitos, el backend cambia el rol a VENDEDOR en el acto (sin revisión del admin). */
export class HttpRoleRequestRepository implements RoleRequestRepository {
  async create(input: RoleChangeInput): Promise<RoleChangeRequest> {
    const raw = await apiRequest(endpoints.roleRequests.create, {
      method: 'POST',
      body: {
        dui: input.dui,
        telefono: input.telefono,
        ...(input.numeroWhatsapp ? { numeroWhatsapp: input.numeroWhatsapp } : {}),
      },
    });
    return toRoleRequest(raw);
  }

  async mine(): Promise<RoleChangeRequest[]> {
    return mapList(await apiRequest(endpoints.roleRequests.mine), toRoleRequest);
  }
}

/** Moderación de la UI -> estado de publicación del backend. */
const MODERATION_TO_ESTADO: Record<ModerationStatus, string> = {
  PENDIENTE: 'PENDIENTE',
  APROBADA: 'ACTIVA',
  RECHAZADA: 'RECHAZADA',
};

export class HttpAdminRepository implements AdminRepository {
  async listPublications(moderacion?: ModerationStatus): Promise<Property[]> {
    const estado = moderacion ? MODERATION_TO_ESTADO[moderacion] : undefined;
    return toPropertyList(await apiRequest(endpoints.admin.publications, { query: { estado, limit: MAX_LIMIT } }));
  }

  /**
   * Toda publicación nueva queda PENDIENTE hasta que el admin decide:
   * APROBADA -> APROBAR (PENDIENTE -> ACTIVA); RECHAZADA -> RECHAZAR (motivo obligatorio).
   */
  async moderate(id: string, decision: 'APROBADA' | 'RECHAZADA', motivo?: string): Promise<void> {
    await apiRequest(endpoints.admin.moderate(id), {
      method: 'PATCH',
      body: { accion: decision === 'RECHAZADA' ? 'RECHAZAR' : 'APROBAR', ...(motivo ? { motivo } : {}) },
    });
  }

  async listUsers(): Promise<User[]> {
    return toUserList(await apiRequest(endpoints.admin.users, { query: { limit: MAX_LIMIT } }));
  }

  async setUserStatus(id: string, estado: UserStatus): Promise<void> {
    const bloquear = estado === 'SUSPENDIDO';
    await apiRequest(endpoints.admin.userStatus(id), {
      method: 'PATCH',
      // Al bloquear el backend exige un motivo (422 si falta).
      body: bloquear ? { estado: 'BLOQUEADA', motivo: 'Cuenta suspendida por el administrador' } : { estado: 'ACTIVA' },
    });
  }

  async listDocuments(): Promise<LegalDocument[]> {
    // Por defecto el backend sólo devuelve los PENDIENTE; se piden los tres estados.
    const estados = ['PENDIENTE', 'APROBADO', 'RECHAZADO'] as const;
    const pages = await Promise.all(
      estados.map((estado) => apiRequest(endpoints.admin.documents, { query: { estado, limit: MAX_LIMIT } })),
    );
    return pages.flatMap((raw) => mapList(raw, toDocument));
  }

  documentFileUrl(id: string): string {
    return buildUrl(endpoints.admin.documentFile(id));
  }

  async reviewDocument(id: string, decision: Exclude<DocumentStatus, 'PENDIENTE'>, comentario?: string) {
    await apiRequest(endpoints.admin.documentReview(id), {
      method: 'PATCH',
      body: { estado: decision, ...(comentario ? { observaciones: comentario } : {}) },
    });
  }

  /** Pendientes (en orden de llegada) más el historial de aprobadas y rechazadas. */
  async listRoleRequests(): Promise<RoleChangeRequest[]> {
    const estados = ['PENDIENTE', 'APROBADA', 'RECHAZADA'] as const;
    const pages = await Promise.all(
      estados.map((estado) => apiRequest(endpoints.admin.roleRequests, { query: { estado, limit: MAX_LIMIT } })),
    );
    return pages.flatMap((raw) => mapList(raw, toRoleRequest));
  }

  /** APROBADA: el usuario pasa a VENDEDOR. RECHAZADA: las observaciones son obligatorias. */
  async resolveRoleRequest(id: string, decision: 'APROBADA' | 'RECHAZADA', comentario?: string): Promise<void> {
    await apiRequest(endpoints.admin.resolveRoleRequest(id), {
      method: 'PATCH',
      body: { estado: decision, ...(comentario ? { observaciones: comentario } : {}) },
    });
  }

  async listAudit(): Promise<AuditEntry[]> {
    return mapList(await apiRequest(endpoints.admin.audit, { query: { limit: MAX_LIMIT } }), toAudit);
  }
}
