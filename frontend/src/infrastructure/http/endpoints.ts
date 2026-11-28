/**
 * Rutas del backend NestJS (relativas a NEXT_PUBLIC_API_URL, que ya incluye /api).
 *
 * ✔ = confirmada en el log del backend ("Mapped {...}")
 * ? = supuesta: si tu controlador usa otro nombre, cámbiala SOLO aquí.
 */
export const endpoints = {
  auth: {
    login: '/auth/login', // ?
    register: '/auth/registro', // ?
    me: '/auth/me', // ?
    logout: '/auth/logout', // ?
    passwordReset: '/auth/recuperar', // ?
  },
  properties: {
    list: '/publicaciones', // ?
    byId: (id: string) => `/publicaciones/${encodeURIComponent(id)}`, // ?
    nearby: '/publicaciones/cercanas', // ?
    inBounds: '/publicaciones/en-area', // ?
    create: '/publicaciones', // ?
    mine: '/vendedor/publicaciones', // ?
    availability: (id: string) => `/vendedor/publicaciones/${encodeURIComponent(id)}/estado`, // ?
  },
  inquiries: {
    send: '/consultas', // ?
    mine: '/consultas/mias', // ?
    received: '/vendedor/consultas', // ?
    reply: (id: string) => `/vendedor/consultas/${encodeURIComponent(id)}/respuesta`, // ?
  },
  roleRequests: {
    create: '/solicitudes-rol', // ?
    mine: '/solicitudes-rol/mias', // ?
  },
  admin: {
    publications: '/admin/publicaciones', // ✔ GET
    moderate: (id: string) => `/admin/publicaciones/${encodeURIComponent(id)}/moderacion`, // ✔ PATCH
    users: '/admin/usuarios', // ✔ GET
    userStatus: (id: string) => `/admin/usuarios/${encodeURIComponent(id)}/estado`, // ✔ PATCH
    documents: '/admin/documentos', // ✔ GET
    documentFile: (id: string) => `/admin/documentos/${encodeURIComponent(id)}/archivo`, // ✔ GET
    documentReview: (id: string) => `/admin/documentos/${encodeURIComponent(id)}/revision`, // ✔ PATCH
    audit: '/admin/auditoria', // ✔ GET
    roleRequests: '/admin/solicitudes-rol', // ?
    resolveRoleRequest: (id: string) => `/admin/solicitudes-rol/${encodeURIComponent(id)}`, // ?
  },
} as const;
