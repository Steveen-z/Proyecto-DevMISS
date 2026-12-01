import type { User, UserRole } from '../entities/User';

/**
 * Qué puede hacer cada rol. Es la ÚNICA fuente de verdad del frontend:
 * menús, botones y rutas protegidas consultan esta tabla.
 * (El backend vuelve a validar cada acción con sus guards: esto es sólo UX.)
 */
export const PERMISSIONS = {
  // Los vendedores también compran (excepto sus propias publicaciones: ver esPropia()).
  guardarFavoritos: ['CLIENTE', 'VENDEDOR'],
  enviarConsulta: ['CLIENTE', 'VENDEDOR'],
  solicitarSerVendedor: ['CLIENTE'],
  publicarPropiedad: ['VENDEDOR'],
  gestionarMisPublicaciones: ['VENDEDOR'],
  responderConsultas: ['VENDEDOR'],
  moderarPublicaciones: ['ADMIN'],
  gestionarUsuarios: ['ADMIN'],
  revisarDocumentos: ['ADMIN'],
  aprobarSolicitudesRol: ['ADMIN'],
  verAuditoria: ['ADMIN'],
} as const satisfies Record<string, readonly UserRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(user: User | null | undefined, permission: Permission): boolean {
  if (!user || user.estado === 'SUSPENDIDO') return false;
  return (PERMISSIONS[permission] as readonly UserRole[]).includes(user.rol);
}

/** Un vendedor no puede comprar, guardar ni contactar por su propia publicación. */
export function esPropia(user: User | null | undefined, property: { vendedorId?: string }): boolean {
  return !!user && !!property.vendedorId && user.id === property.vendedorId;
}

export function hasRole(user: User | null | undefined, roles: readonly UserRole[]): boolean {
  return !!user && roles.includes(user.rol);
}
