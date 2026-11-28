/**
 * Adaptadores entre el JSON del backend y las entidades del dominio.
 * Aceptan nombres de campo en español o inglés (ej. "precio" o "price",
 * "id_publicacion" o "id") y puntos GeoJSON de PostGIS.
 */
import type {
  ModerationStatus,
  Paginated,
  Property,
  PropertyStatus,
  PropertyType,
} from '@/domain/entities/Property';
import { normalizeRole, type AuthSession, type User } from '@/domain/entities/User';
import type {
  AuditEntry,
  DocumentStatus,
  Inquiry,
  LegalDocument,
  RequestStatus,
  RoleChangeRequest,
} from '@/domain/entities/Workflow';
import { config } from '../config';

// El JSON del backend puede variar; se lee de forma defensiva.
type Json = any; // eslint-disable-line

const pick = (o: Json, ...keys: string[]) => {
  for (const k of keys) if (o?.[k] !== undefined && o?.[k] !== null) return o[k];
  return undefined;
};

const num = (v: unknown): number | undefined => {
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

const str = (v: unknown, fallback = ''): string => (v === undefined || v === null ? fallback : String(v));

const upper = (v: unknown, fallback: string) => str(v, fallback).toUpperCase();

export function absoluteUrl(src: string): string {
  if (/^(https?:)?\/\//.test(src) || src.startsWith('data:') || src.startsWith('blob:')) return src;
  if (src.startsWith('/images/')) return src; // imágenes locales del frontend
  return `${config.apiOrigin}${src.startsWith('/') ? '' : '/'}${src}`;
}

function readCoordinates(raw: Json): { lat: number; lng: number } {
  const loc = pick(raw, 'ubicacion', 'location') ?? raw;
  const geo = pick(loc, 'geom', 'punto', 'point', 'coordenadas') ?? pick(raw, 'geom', 'punto', 'point');
  if (geo?.coordinates?.length === 2) {
    return { lat: Number(geo.coordinates[1]), lng: Number(geo.coordinates[0]) };
  }
  return {
    lat: num(pick(loc, 'lat', 'latitud', 'latitude')) ?? 0,
    lng: num(pick(loc, 'lng', 'lon', 'longitud', 'longitude')) ?? 0,
  };
}

function toModeration(v: unknown): ModerationStatus {
  const s = upper(v, 'APROBADA');
  if (s.startsWith('PEND') || s.startsWith('REVIS')) return 'PENDIENTE';
  if (s.startsWith('RECHAZ')) return 'RECHAZADA';
  return 'APROBADA';
}

export function toProperty(raw: Json): Property {
  const loc = pick(raw, 'ubicacion', 'location') ?? raw;
  const imgs: Json[] = pick(raw, 'imagenes', 'images', 'fotos', 'photos') ?? [];
  const vendedor = pick(raw, 'vendedor', 'usuario', 'owner');
  const id = str(pick(raw, 'id', 'id_publicacion', 'idPublicacion', 'id_propiedad', '_id'));
  return {
    id,
    codigo: str(pick(raw, 'codigo', 'code'), `MB-${id.padStart(3, '0')}`),
    titulo: str(pick(raw, 'titulo', 'title', 'nombre'), 'Propiedad'),
    descripcion: str(pick(raw, 'descripcion', 'description')),
    tipo: upper(pick(raw, 'tipo', 'type', 'tipoPropiedad', 'tipo_propiedad'), 'CASA') as PropertyType,
    estado: upper(pick(raw, 'disponibilidad', 'estado', 'status'), 'DISPONIBLE') as PropertyStatus,
    moderacion: toModeration(pick(raw, 'moderacion', 'estadoModeracion', 'estado_moderacion', 'estadoPublicacion')),
    motivoRechazo: pick(raw, 'motivoRechazo', 'motivo_rechazo', 'motivo'),
    precio: num(pick(raw, 'precio', 'price')) ?? 0,
    habitaciones: num(pick(raw, 'habitaciones', 'bedrooms', 'rooms')),
    banos: num(pick(raw, 'banos', 'baños', 'bathrooms')),
    areaM2: num(pick(raw, 'areaM2', 'area', 'area_m2', 'metrosCuadrados')),
    imagenes: imgs
      .map((i) => (typeof i === 'string' ? i : pick(i, 'url', 'ruta', 'path')))
      .filter(Boolean)
      .map(absoluteUrl),
    ubicacion: {
      ...readCoordinates(raw),
      departamento: str(pick(loc, 'departamento', 'department', 'state')),
      municipio: str(pick(loc, 'municipio', 'municipality', 'city')),
      colonia: pick(loc, 'colonia', 'neighborhood'),
      direccion: pick(loc, 'direccion', 'address'),
      referencia: pick(loc, 'referencia', 'reference'),
    },
    vendedorId: pick(raw, 'vendedorId', 'id_vendedor', 'usuarioId', 'id_usuario')?.toString() ?? pick(vendedor, 'id')?.toString(),
    vendedorNombre: pick(raw, 'vendedorNombre') ?? pick(vendedor, 'nombreCompleto', 'nombre', 'nombreComercial', 'nombre_comercial'),
    creadoEn: pick(raw, 'creadoEn', 'createdAt', 'fecha_publicacion', 'fechaPublicacion'),
  };
}

const listOf = (raw: Json): Json[] =>
  Array.isArray(raw) ? raw : (pick(raw, 'data', 'items', 'results') ?? []);

export function toPropertyList(raw: Json): Property[] {
  return listOf(raw).map(toProperty);
}

export function toPaginated(raw: Json, page: number, limit: number): Paginated<Property> {
  const data = toPropertyList(raw);
  const meta = pick(raw, 'meta') ?? raw;
  const total = num(pick(meta, 'total', 'totalItems', 'count')) ?? data.length;
  const lim = num(pick(meta, 'limit', 'perPage')) ?? limit;
  return {
    data,
    total,
    page: num(pick(meta, 'page', 'currentPage')) ?? page,
    limit: lim,
    totalPages: num(pick(meta, 'totalPages', 'lastPage')) ?? Math.max(1, Math.ceil(total / lim)),
  };
}

export function toUser(raw: Json): User {
  const estado = upper(pick(raw, 'estado', 'status'), 'ACTIVO');
  return {
    id: str(pick(raw, 'id', 'id_usuario', 'idUsuario', 'userId', 'sub')),
    nombreCompleto: str(pick(raw, 'nombreCompleto', 'nombre_completo', 'nombre', 'fullName', 'name')),
    email: str(pick(raw, 'email', 'correo')),
    telefono: pick(raw, 'telefono', 'phone'),
    rol: normalizeRole(pick(raw, 'rol', 'role')),
    estado: estado.startsWith('SUSP') || estado.startsWith('INACT') || estado.startsWith('BLOQ') ? 'SUSPENDIDO' : 'ACTIVO',
    creadoEn: pick(raw, 'creadoEn', 'createdAt', 'fecha_registro'),
  };
}

export function toUserList(raw: Json): User[] {
  return listOf(raw).map(toUser);
}

/** Acepta { user }, { usuario }, { access_token, user } o el usuario directo. */
export function toSession(raw: Json): AuthSession {
  const token = pick(raw, 'access_token', 'accessToken', 'token');
  const userRaw = pick(raw, 'user', 'usuario') ?? (pick(raw, 'email', 'correo') ? raw : {});
  return { token: token ? String(token) : undefined, user: toUser(userRaw) };
}

const toRequestStatus = (v: unknown): RequestStatus => {
  const s = upper(v, 'PENDIENTE');
  return s.startsWith('APROB') ? 'APROBADA' : s.startsWith('RECHAZ') ? 'RECHAZADA' : 'PENDIENTE';
};

export function toInquiry(raw: Json): Inquiry {
  const prop = pick(raw, 'publicacion', 'propiedad');
  const cliente = pick(raw, 'cliente', 'usuario');
  const respuesta = pick(raw, 'respuesta', 'reply');
  return {
    id: str(pick(raw, 'id', 'id_consulta')),
    propiedadId: str(pick(raw, 'propiedadId', 'publicacionId', 'id_publicacion') ?? pick(prop, 'id')),
    propiedadTitulo: str(pick(raw, 'propiedadTitulo') ?? pick(prop, 'titulo'), 'Propiedad'),
    clienteId: str(pick(raw, 'clienteId', 'id_usuario') ?? pick(cliente, 'id')),
    clienteNombre: str(pick(raw, 'clienteNombre') ?? pick(cliente, 'nombreCompleto', 'nombre'), 'Cliente'),
    clienteEmail: pick(raw, 'clienteEmail') ?? pick(cliente, 'email', 'correo'),
    vendedorId: pick(raw, 'vendedorId', 'id_vendedor')?.toString(),
    mensaje: str(pick(raw, 'mensaje', 'message')),
    respuesta,
    estado: respuesta || upper(pick(raw, 'estado'), '').startsWith('RESP') ? 'RESPONDIDA' : 'PENDIENTE',
    creadoEn: str(pick(raw, 'creadoEn', 'createdAt', 'fecha'), new Date().toISOString()),
  };
}

export function toRoleRequest(raw: Json): RoleChangeRequest {
  const user = pick(raw, 'usuario', 'user');
  return {
    id: str(pick(raw, 'id', 'id_solicitud')),
    usuarioId: str(pick(raw, 'usuarioId', 'id_usuario') ?? pick(user, 'id')),
    usuarioNombre: str(pick(raw, 'usuarioNombre') ?? pick(user, 'nombreCompleto', 'nombre'), 'Usuario'),
    usuarioEmail: pick(raw, 'usuarioEmail') ?? pick(user, 'email', 'correo'),
    nombreComercial: str(pick(raw, 'nombreComercial', 'nombre_comercial')),
    telefono: str(pick(raw, 'telefono')),
    motivo: str(pick(raw, 'motivo', 'justificacion')),
    estado: toRequestStatus(pick(raw, 'estado')),
    comentario: pick(raw, 'comentario', 'observacion'),
    creadoEn: str(pick(raw, 'creadoEn', 'createdAt', 'fecha_solicitud'), new Date().toISOString()),
  };
}

export function toDocument(raw: Json): LegalDocument {
  const prop = pick(raw, 'publicacion', 'propiedad');
  const s = upper(pick(raw, 'estado', 'estadoRevision'), 'PENDIENTE');
  const estado: DocumentStatus = s.startsWith('APROB') ? 'APROBADO' : s.startsWith('RECHAZ') ? 'RECHAZADO' : 'PENDIENTE';
  return {
    id: str(pick(raw, 'id', 'id_documento')),
    propiedadId: str(pick(raw, 'propiedadId', 'publicacionId', 'id_publicacion') ?? pick(prop, 'id')),
    propiedadTitulo: str(pick(raw, 'propiedadTitulo') ?? pick(prop, 'titulo'), 'Propiedad'),
    vendedorNombre: pick(raw, 'vendedorNombre') ?? pick(pick(raw, 'vendedor'), 'nombreCompleto', 'nombre'),
    tipo: str(pick(raw, 'tipo', 'tipoDocumento', 'tipo_documento'), 'Documento'),
    nombreArchivo: str(pick(raw, 'nombreArchivo', 'nombre_archivo', 'nombre'), 'archivo'),
    url: pick(raw, 'url'),
    estado,
    comentario: pick(raw, 'comentario', 'observacion'),
    subidoEn: str(pick(raw, 'subidoEn', 'createdAt', 'fecha_subida'), new Date().toISOString()),
  };
}

export function toAudit(raw: Json): AuditEntry {
  const user = pick(raw, 'usuario', 'user');
  return {
    id: str(pick(raw, 'id', 'id_auditoria')),
    fecha: str(pick(raw, 'fecha', 'createdAt', 'creadoEn'), new Date().toISOString()),
    usuario: str(pick(raw, 'usuarioNombre') ?? pick(user, 'email', 'nombreCompleto', 'nombre') ?? pick(raw, 'usuarioId', 'id_usuario'), 'Sistema'),
    accion: str(pick(raw, 'accion', 'action', 'evento')),
    detalle: (() => {
      const d = pick(raw, 'detalle', 'descripcion', 'datos', 'metadata');
      return d === undefined ? undefined : typeof d === 'string' ? d : JSON.stringify(d);
    })(),
  };
}

export const mapList = <T>(raw: Json, fn: (r: Json) => T): T[] => listOf(raw).map(fn);
