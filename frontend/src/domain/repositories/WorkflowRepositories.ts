import type { ModerationStatus, Property } from '../entities/Property';
import type { User, UserStatus } from '../entities/User';
import type {
  AuditEntry,
  DocumentStatus,
  Inquiry,
  LegalDocument,
  RoleChangeInput,
  RoleChangeRequest,
} from '../entities/Workflow';

/** Consultas entre CLIENTE y VENDEDOR. */
export interface InquiryRepository {
  send(propiedadId: string, mensaje: string): Promise<Inquiry>;
  /** CLIENTE: consultas que envió. */
  mine(): Promise<Inquiry[]>;
  /** VENDEDOR: consultas recibidas sobre sus propiedades. */
  received(): Promise<Inquiry[]>;
  reply(id: string, respuesta: string): Promise<Inquiry>;
}

/** CLIENTE -> solicitud para convertirse en VENDEDOR. */
export interface RoleRequestRepository {
  create(input: RoleChangeInput): Promise<RoleChangeRequest>;
  mine(): Promise<RoleChangeRequest[]>;
}

/** Operaciones exclusivas del ADMIN (rutas /api/admin/...). */
export interface AdminRepository {
  listPublications(moderacion?: ModerationStatus): Promise<Property[]>;
  moderate(id: string, decision: 'APROBADA' | 'RECHAZADA', motivo?: string): Promise<void>;
  listUsers(): Promise<User[]>;
  setUserStatus(id: string, estado: UserStatus): Promise<void>;
  listDocuments(): Promise<LegalDocument[]>;
  documentFileUrl(id: string): string;
  reviewDocument(id: string, decision: Exclude<DocumentStatus, 'PENDIENTE'>, comentario?: string): Promise<void>;
  listRoleRequests(): Promise<RoleChangeRequest[]>;
  resolveRoleRequest(id: string, decision: 'APROBADA' | 'RECHAZADA', comentario?: string): Promise<void>;
  listAudit(): Promise<AuditEntry[]>;
}
