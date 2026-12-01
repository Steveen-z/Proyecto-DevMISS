/**
 * Rutas del backend NestJS (relativas a NEXT_PUBLIC_API_URL, que ya incluye /api).
 * Todas están tomadas de los controladores de backend/src/modules/*.
 */
const enc = encodeURIComponent;

export const endpoints = {
  auth: {
    login: '/auth/login', // POST
    registerClient: '/auth/registro/cliente', // POST
    registerSeller: '/auth/registro/vendedor', // POST
    me: '/auth/me', // GET / PATCH
    logout: '/auth/logout', // POST
    csrf: '/auth/csrf', // GET
    whatsappSend: '/auth/whatsapp/enviar-codigo', // POST { telefono } (nueva en el backend)
    whatsappVerify: '/auth/whatsapp/verificar', // POST { telefono, codigo } (nueva en el backend)
  },
  properties: {
    /** GET con filtros; con lat, lng y radioKm busca por cercanía. */
    list: '/publicaciones',
    byId: (id: string) => `/publicaciones/${enc(id)}`, // GET / PATCH
    create: '/publicaciones', // POST (JSON)
    mine: '/publicaciones/mias', // GET (VENDEDOR)
    priceHistory: (id: string) => `/publicaciones/${enc(id)}/historial-precios`,
    whatsapp: (id: string) => `/publicaciones/${enc(id)}/whatsapp`,
    price: (id: string) => `/publicaciones/${enc(id)}/precio`, // PATCH
    pause: (id: string) => `/publicaciones/${enc(id)}/pausar`, // POST
    reactivate: (id: string) => `/publicaciones/${enc(id)}/reactivar`, // POST
    markSold: (id: string) => `/publicaciones/${enc(id)}/marcar-vendida`, // POST
    markRented: (id: string) => `/publicaciones/${enc(id)}/marcar-rentada`, // POST
    photos: (id: string) => `/publicaciones/${enc(id)}/fotografias`, // POST { fotografias }
    photo: (id: string, foto: string) => `/publicaciones/${enc(id)}/fotografias/${enc(foto)}`, // DELETE
    cover: (id: string, foto: string) => `/publicaciones/${enc(id)}/fotografias/${enc(foto)}/portada`, // PATCH
  },
  files: {
    /** multipart, campo "archivo" -> { ruta, url } */
    image: '/archivos/imagenes',
    /** multipart, campo "archivo" -> { ruta } (privado) */
    document: '/archivos/documentos',
  },
  seller: {
    documents: '/vendedores/me/documentos', // GET / POST
  },
  roleRequests: {
    create: '/cambio-rol/solicitudes', // POST (CLIENTE)
    mine: '/cambio-rol/solicitudes', // GET
  },
  comparisons: {
    create: '/comparaciones', // POST { idsPublicaciones } (2 a 4, mismo tipo y operación)
  },
  notifications: {
    list: '/notificaciones', // GET ?soloNoLeidas&page&limit -> { items, total, noLeidas }
    unreadCount: '/notificaciones/no-leidas/conteo', // GET -> { noLeidas }
    markAllRead: '/notificaciones/leer-todas', // PATCH
    markRead: (id: string) => `/notificaciones/${enc(id)}/leida`, // PATCH
  },
  favorites: {
    list: '/favoritos',
    toggle: (id: string) => `/favoritos/${enc(id)}/alternar`,
  },
  admin: {
    publications: '/admin/publicaciones', // GET
    moderate: (id: string) => `/admin/publicaciones/${enc(id)}/moderacion`, // PATCH { accion, motivo }
    users: '/admin/usuarios', // GET
    userStatus: (id: string) => `/admin/usuarios/${enc(id)}/estado`, // PATCH { estado, motivo }
    documents: '/admin/documentos', // GET
    documentFile: (id: string) => `/admin/documentos/${enc(id)}/archivo`, // GET
    documentReview: (id: string) => `/admin/documentos/${enc(id)}/revision`, // PATCH { estado, observaciones }
    audit: '/admin/auditoria', // GET
    roleRequests: '/admin/solicitudes-rol', // GET ?estado=PENDIENTE|APROBADA|RECHAZADA
    resolveRoleRequest: (id: string) => `/admin/solicitudes-rol/${enc(id)}`, // PATCH { estado, observaciones }
  },
} as const;

/** Límite máximo de `limit` que acepta el backend (PaginationQueryDto). */
export const MAX_LIMIT = 50;
