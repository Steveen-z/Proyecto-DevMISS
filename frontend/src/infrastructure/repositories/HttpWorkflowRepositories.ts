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
import { endpoints } from '../http/endpoints';
import {
  mapList,
  toAudit,
  toDocument,
  toInquiry,
  toPropertyList,
  toRoleRequest,
  toUserList,
} from '../http/mappers';

export class HttpInquiryRepository implements InquiryRepository {
  async send(propiedadId: string, mensaje: string): Promise<Inquiry> {
    const raw = await apiRequest(endpoints.inquiries.send, {
      method: 'POST',
      body: { publicacionId: propiedadId, propiedadId, mensaje },
    });
    return toInquiry(raw);
  }

  async mine(): Promise<Inquiry[]> {
    return mapList(await apiRequest(endpoints.inquiries.mine), toInquiry);
  }

  async received(): Promise<Inquiry[]> {
    return mapList(await apiRequest(endpoints.inquiries.received), toInquiry);
  }

  async reply(id: string, respuesta: string): Promise<Inquiry> {
    return toInquiry(await apiRequest(endpoints.inquiries.reply(id), { method: 'PATCH', body: { respuesta } }));
  }
}

export class HttpRoleRequestRepository implements RoleRequestRepository {
  async create(input: RoleChangeInput): Promise<RoleChangeRequest> {
    const raw = await apiRequest(endpoints.roleRequests.create, {
      method: 'POST',
      body: { ...input, rolSolicitado: 'VENDEDOR' },
    });
    return toRoleRequest(raw);
  }

  async mine(): Promise<RoleChangeRequest[]> {
    return mapList(await apiRequest(endpoints.roleRequests.mine), toRoleRequest);
  }
}

export class HttpAdminRepository implements AdminRepository {
  async listPublications(moderacion?: ModerationStatus): Promise<Property[]> {
    return toPropertyList(await apiRequest(endpoints.admin.publications, { query: { estado: moderacion } }));
  }

  async moderate(id: string, decision: 'APROBADA' | 'RECHAZADA', motivo?: string): Promise<void> {
    await apiRequest(endpoints.admin.moderate(id), { method: 'PATCH', body: { estado: decision, motivo } });
  }

  async listUsers(): Promise<User[]> {
    return toUserList(await apiRequest(endpoints.admin.users));
  }

  async setUserStatus(id: string, estado: UserStatus): Promise<void> {
    await apiRequest(endpoints.admin.userStatus(id), { method: 'PATCH', body: { estado } });
  }

  async listDocuments(): Promise<LegalDocument[]> {
    return mapList(await apiRequest(endpoints.admin.documents), toDocument);
  }

  documentFileUrl(id: string): string {
    return buildUrl(endpoints.admin.documentFile(id));
  }

  async reviewDocument(id: string, decision: Exclude<DocumentStatus, 'PENDIENTE'>, comentario?: string) {
    await apiRequest(endpoints.admin.documentReview(id), { method: 'PATCH', body: { estado: decision, comentario } });
  }

  async listRoleRequests(): Promise<RoleChangeRequest[]> {
    return mapList(await apiRequest(endpoints.admin.roleRequests), toRoleRequest);
  }

  async resolveRoleRequest(id: string, decision: 'APROBADA' | 'RECHAZADA', comentario?: string) {
    await apiRequest(endpoints.admin.resolveRoleRequest(id), { method: 'PATCH', body: { estado: decision, comentario } });
  }

  async listAudit(): Promise<AuditEntry[]> {
    return mapList(await apiRequest(endpoints.admin.audit), toAudit);
  }
}
