/**
 * Roles definidos en el backend (usuarios.rol):
 *   CHECK (rol IN ('CLIENTE', 'VENDEDOR', 'ADMIN'))
 * Toda cuenta nueva nace como CLIENTE. Para ser VENDEDOR, el cliente envía una
 * solicitud de cambio de rol que el ADMIN aprueba.
 */
export type UserRole = 'CLIENTE' | 'VENDEDOR' | 'ADMIN';

export const USER_ROLES: UserRole[] = ['CLIENTE', 'VENDEDOR', 'ADMIN'];

export const ROLE_LABEL: Record<UserRole, string> = {
  CLIENTE: 'Cliente',
  VENDEDOR: 'Vendedor',
  ADMIN: 'Administrador',
};

export type UserStatus = 'ACTIVO' | 'SUSPENDIDO';

export interface User {
  id: string;
  nombreCompleto: string;
  email: string;
  telefono?: string;
  /** true cuando el usuario confirmó con un código que su teléfono usa WhatsApp. */
  whatsappVerificado?: boolean;
  rol: UserRole;
  estado?: UserStatus;
  creadoEn?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  nombreCompleto: string;
  email: string;
  telefono: string;
  password: string;
}

/** Con cookie HttpOnly el token no llega al navegador: por eso es opcional. */
export interface AuthSession {
  token?: string;
  user: User;
}

export function normalizeRole(raw: unknown): UserRole {
  const r = String(raw ?? '').toUpperCase();
  if (r.startsWith('ADMIN')) return 'ADMIN';
  if (r.startsWith('VEND')) return 'VENDEDOR';
  return 'CLIENTE';
}

/** Iniciales para el avatar (ej. "Mario Bonilla" -> "MB"). */
export function getInitials(nombre: string): string {
  const parts = nombre.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}
