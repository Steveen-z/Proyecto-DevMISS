import type { UserRole } from '@/domain/entities/User';

/**
 * Configuración de la interfaz por rol.
 *
 * Regla: cada acción aparece en UN solo lugar.
 *  - Encabezado: navegación pública + (sólo vendedor) "Publicar propiedad" + menú de cuenta.
 *  - Menú de cuenta (avatar): "Mi panel" y "Cerrar sesión".
 *  - Panel lateral (/perfil y subpáginas): las secciones propias del rol + configuración.
 *  - Banner de inicio: sólo avisos útiles para ese rol (si no hay nada pendiente, no se muestra).
 */

export type IconName = 'user' | 'plus' | 'heart' | 'chat' | 'store' | 'list' | 'shield' | 'file' | 'users' | 'clock' | 'home' | 'bell';

export interface NavItem {
  href: string;
  label: string;
  description?: string;
  icon?: IconName;
}

export interface RoleUI {
  label: string;
  /** Título del panel del rol. */
  panelTitle: string;
  /** Texto bajo el nombre del usuario. */
  tagline: string;
  /** Botón destacado del encabezado (sólo si el rol tiene una acción principal). */
  headerCta?: NavItem;
  /** ¿Ve "Vender" en el menú principal? (página informativa para quien aún no vende). */
  showSellNav: boolean;
  /** Secciones del panel lateral. */
  activityTitle: string;
  activity: NavItem[];
  detailHint: string;
}

export const ROLE_UI: Record<UserRole, RoleUI> = {
  CLIENTE: {
    label: 'Cliente',
    panelTitle: 'Mi perfil',
    tagline: 'Usuario registrado',
    showSellNav: true,
    activityTitle: 'Mi actividad',
    activity: [
      { href: '/cliente/guardadas', label: 'Propiedades guardadas', icon: 'heart' },
      { href: '/notificaciones', label: 'Notificaciones', icon: 'bell' },
      { href: '/cliente/ser-vendedor', label: 'Quiero vender', icon: 'store' },
    ],
    detailHint: 'Chatea con el vendedor por WhatsApp para resolver dudas o agendar una visita.',
  },
  VENDEDOR: {
    label: 'Vendedor',
    panelTitle: 'Mi panel de vendedor',
    tagline: 'Vendedor verificado',
    headerCta: { href: '/publicar', label: 'Publicar propiedad', icon: 'plus' },
    showSellNav: false,
    activityTitle: 'Mis ventas',
    activity: [
      { href: '/vendedor/publicaciones', label: 'Mis publicaciones', icon: 'list' },
      { href: '/cliente/guardadas', label: 'Propiedades guardadas', icon: 'heart' },
      { href: '/notificaciones', label: 'Notificaciones', icon: 'bell' },
    ],
    detailHint: 'Como vendedor puedes comprar propiedades de otros vendedores y ver el estado de las tuyas.',
  },
  ADMIN: {
    label: 'Administrador',
    panelTitle: 'Panel de administración',
    tagline: 'Administrador del sistema',
    showSellNav: false,
    activityTitle: 'Administración',
    activity: [
      { href: '/admin/publicaciones', label: 'Moderar publicaciones', icon: 'list' },
      { href: '/admin/solicitudes', label: 'Solicitudes de vendedor', icon: 'store' },
      { href: '/admin/documentos', label: 'Documentos legales', icon: 'file' },
      { href: '/admin/usuarios', label: 'Usuarios', icon: 'users' },
      { href: '/admin/auditoria', label: 'Auditoría', icon: 'clock' },
    ],
    detailHint: 'Como administrador ves todas las publicaciones, incluidas las que están en revisión.',
  },
};

/** Configuración común a todos los roles (panel lateral). */
export const SETTINGS: NavItem[] = [
  { href: '/perfil?seccion=datos', label: 'Datos personales' },
  { href: '/perfil?seccion=seguridad', label: 'Seguridad' },
];

/** Banner de inicio para visitantes. */
export const GUEST_BANNER = {
  title: '¿Quieres vender tu propiedad?',
  text: 'Crea tu cuenta gratis, solicita el rol de vendedor y llega a compradores de todo El Salvador.',
  cta: { href: '/registro', label: 'Crear cuenta' },
};

/** Banner de inicio para clientes (su siguiente paso natural). */
export const CLIENT_BANNER = {
  title: '¿Tienes una propiedad para vender?',
  text: 'Solicita el rol de vendedor y publica tus casas, lotes y terrenos en InmobiSV.',
  cta: { href: '/cliente/ser-vendedor', label: 'Solicitar ser vendedor' },
};
