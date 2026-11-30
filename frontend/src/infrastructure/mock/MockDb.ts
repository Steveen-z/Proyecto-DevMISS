/**
 * "Base de datos" en el navegador para el modo de prueba.
 * Se guarda en localStorage para que los cambios sobrevivan a una recarga.
 */
import type { Property } from '@/domain/entities/Property';
import type { User } from '@/domain/entities/User';
import type { AuditEntry, Inquiry, LegalDocument, RoleChangeRequest } from '@/domain/entities/Workflow';
import {
  MOCK_AUDIT,
  MOCK_DOCUMENTS,
  MOCK_INQUIRIES,
  MOCK_PROPERTIES,
  MOCK_ROLE_REQUESTS,
  MOCK_USERS,
  type StoredUser,
} from './mockData';

const KEY = 'inmobisv.mock.v4';

interface State {
  users: StoredUser[];
  properties: Property[];
  inquiries: Inquiry[];
  requests: RoleChangeRequest[];
  documents: LegalDocument[];
  audit: AuditEntry[];
  sessionUserId: string | null;
  /** Códigos de verificación de WhatsApp pendientes, por usuario. */
  whatsappCodes: Record<string, { telefono: string; codigo: string; expira: number; intentos: number }>;
}

const seed = (): State => ({
  users: structuredClone(MOCK_USERS),
  properties: structuredClone(MOCK_PROPERTIES),
  inquiries: structuredClone(MOCK_INQUIRIES),
  requests: structuredClone(MOCK_ROLE_REQUESTS),
  documents: structuredClone(MOCK_DOCUMENTS),
  audit: structuredClone(MOCK_AUDIT),
  sessionUserId: null,
  whatsappCodes: {},
});

let cache: State | null = null;

export const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

export function db(): State {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as State) : seed();
  } catch {
    cache = seed();
  }
  return cache;
}

export function save() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db()));
  } catch {
    throw new Error('El almacenamiento del navegador está lleno. Usa menos fotografías en modo de prueba.');
  }
}

export function stripPassword({ password: _p, ...user }: StoredUser): User {
  void _p;
  return user;
}

export function currentUser(): User | null {
  const s = db();
  const u = s.users.find((x) => x.id === s.sessionUserId);
  return u ? stripPassword(u) : null;
}

/** Lanza 401/403 simulados igual que lo haría el backend. */
export function requireUser(...roles: User['rol'][]): User {
  const u = currentUser();
  if (!u) throw new Error('Debes iniciar sesión.');
  if (u.estado === 'SUSPENDIDO') throw new Error('Tu cuenta está suspendida.');
  if (roles.length && !roles.includes(u.rol)) throw new Error('Tu rol no tiene permiso para realizar esta acción.');
  return u;
}

export function log(accion: string, detalle?: string) {
  const u = currentUser();
  db().audit.unshift({
    id: `a${Date.now()}`,
    fecha: new Date().toISOString(),
    usuario: u?.email ?? 'sistema',
    accion,
    detalle,
  });
}

export const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}`;
