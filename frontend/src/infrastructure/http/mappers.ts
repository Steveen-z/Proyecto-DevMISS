/**
 * Adaptadores entre el JSON del backend y las entidades del dominio.
 * Aceptan nombres de campo en español o inglés (ej. "precio" o "price",
 * "id_publicacion" o "id") y puntos GeoJSON de PostGIS.
 */
import type {
  ModerationStatus,
  Paginated,
  Property,
  PropertyPhoto,
  PropertyStatus,
  PropertyType,
} from '@/domain/entities/Property';
import type { Comparison } from '@/domain/entities/Comparison';
import { normalizeRole, type AuthSession, type User } from '@/domain/entities/User';
import type {
  AuditEntry,
  DocumentStatus,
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

/**
 * El backend usa un solo campo `estado` (ACTIVA, PAUSADA, VENDIDA, RENTADA,
 * PENDIENTE, RECHAZADA). La UI lo separa en disponibilidad y moderación.
 */
export function splitBackendStatus(v: unknown): { estado: PropertyStatus; moderacion: ModerationStatus } {
  switch (upper(v, 'ACTIVA')) {
    case 'PAUSADA':
      return { estado: 'RESERVADA', moderacion: 'APROBADA' };
    case 'VENDIDA':
    case 'RENTADA':
      return { estado: 'VENDIDA', moderacion: 'APROBADA' };
    case 'PENDIENTE':
      return { estado: 'DISPONIBLE', moderacion: 'PENDIENTE' };
    case 'RECHAZADA':
      return { estado: 'DISPONIBLE', moderacion: 'RECHAZADA' };
    default:
      return { estado: 'DISPONIBLE', moderacion: 'APROBADA' };
  }
}

function toPropertyType(v: unknown): PropertyType {
  const s = upper(v, 'TERRENO');
  return s === 'CASA' || s === 'LOTE' ? s : 'TERRENO';
}

function readImages(raw: Json): string[] {
  const fotos: Json[] = pick(raw, 'fotografias', 'imagenes') ?? [];
  const ordered = [...fotos].sort((a, b) => Number(!!pick(b, 'esPortada')) - Number(!!pick(a, 'esPortada')));
  const urls = ordered
    .map((i) => (typeof i === 'string' ? i : pick(i, 'urlImagen', 'url')))
    .filter(Boolean) as string[];
  const portada = pick(raw, 'portadaUrl');
  if (!urls.length && portada) urls.push(portada);
  return urls.map(absoluteUrl);
}

function readPhotos(raw: Json): PropertyPhoto[] | undefined {
  const fotos: Json[] | undefined = pick(raw, 'fotografias');
  if (!Array.isArray(fotos) || !fotos.every((f) => typeof f === 'object' && pick(f, 'idFotografia') !== undefined)) return undefined;
  return [...fotos]
    .sort((a, b) => Number(pick(a, 'orden') ?? 0) - Number(pick(b, 'orden') ?? 0))
    .map((f) => ({ id: str(pick(f, 'idFotografia')), url: absoluteUrl(str(pick(f, 'urlImagen'))), portada: !!pick(f, 'esPortada') }));
}

/** Acepta el detalle (VistaDetalle), la fila del listado (PublicacionResumen) y la fila del admin. */
export function toProperty(raw: Json): Property {
  const loc = pick(raw, 'ubicacion') ?? raw;
  const casa = pick(raw, 'casa') ?? raw;
  const terreno = pick(raw, 'terreno') ?? raw;
  const vendedor = pick(raw, 'vendedor');
  const id = str(pick(raw, 'idPublicacion', 'id'));
  const op = upper(pick(raw, 'tipoOperacion'), '');
  return {
    id,
    codigo: `MB-${id.padStart(3, '0')}`,
    titulo: str(pick(raw, 'titulo'), 'Propiedad'),
    descripcion: str(pick(raw, 'descripcion')),
    tipo: toPropertyType(pick(raw, 'tipoPropiedad', 'tipo')),
    operacion: op === 'VENTA' || op === 'RENTA' ? op : undefined,
    ...splitBackendStatus(pick(raw, 'estado')),
    motivoRechazo: pick(raw, 'motivoRechazo'),
    precio: num(pick(raw, 'precio')) ?? 0,
    habitaciones: num(pick(casa, 'habitaciones')),
    banos: num(pick(casa, 'banos')),
    areaM2: num(pick(terreno, 'areaM2')),
    areaConstruidaM2: num(pick(casa, 'areaConstruidaM2')),
    imagenes: readImages(raw),
    fotos: readPhotos(raw),
    ubicacion: {
      // El propietario y el admin reciben las coordenadas exactas; el resto, el punto aproximado.
      lat: num(pick(loc, 'latitudExacta', 'latitud')) ?? 0,
      lng: num(pick(loc, 'longitudExacta', 'longitud')) ?? 0,
      departamento: str(pick(loc, 'departamento')),
      municipio: str(pick(loc, 'municipio')),
      colonia: pick(loc, 'distrito'),
      direccion: pick(loc, 'direccionDetalle'),
    },
    // Id de USUARIO del vendedor (se compara con user.id); el idVendedor es otro identificador.
    vendedorId: pick(vendedor, 'idUsuario')?.toString(),
    vendedorNombre: pick(vendedor, 'nombre'),
    vendedorTelefono: pick(raw, 'vendedorTelefono') ?? pick(vendedor, 'telefono'),
    vendedorWhatsapp: Boolean(pick(vendedor, 'tieneWhatsapp') ?? pick(raw, 'vendedorWhatsapp')),
    creadoEn: pick(raw, 'fechaPublicacion'),
  };
}

const listOf = (raw: Json): Json[] => (Array.isArray(raw) ? raw : (pick(raw, 'items', 'data') ?? []));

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
  const estado = upper(pick(raw, 'estadoCuenta', 'estado'), 'ACTIVA');
  return {
    id: str(pick(raw, 'idUsuario', 'id')),
    nombreCompleto: str(pick(raw, 'nombreCompleto', 'nombre')),
    email: str(pick(raw, 'correo', 'email')),
    telefono: pick(raw, 'telefono') ?? undefined,
    whatsappVerificado: Boolean(pick(raw, 'whatsappVerificado', 'whatsapp_verificado')),
    rol: normalizeRole(pick(raw, 'rol')),
    estado: estado.startsWith('SUSP') || estado.startsWith('INACT') || estado.startsWith('BLOQ') ? 'SUSPENDIDO' : 'ACTIVO',
    creadoEn: pick(raw, 'fechaRegistro'),
  };
}

export function toUserList(raw: Json): User[] {
  return listOf(raw).map(toUser);
}

/** Acepta { user }, { usuario }, { access_token, user } o el usuario directo. */
export function toSession(raw: Json): AuthSession {
  const token = pick(raw, 'token');
  const userRaw = pick(raw, 'usuario') ?? (pick(raw, 'correo') ? raw : {});
  return { token: token ? String(token) : undefined, user: toUser(userRaw) };
}

const toRequestStatus = (v: unknown): RequestStatus => {
  const s = upper(v, 'PENDIENTE');
  return s.startsWith('APROB') ? 'APROBADA' : s.startsWith('RECHAZ') ? 'RECHAZADA' : 'PENDIENTE';
};

/** SolicitudCambioRol (cliente) o SolicitudParaAdmin (cola del admin, con `usuario`). */
export function toRoleRequest(raw: Json): RoleChangeRequest {
  const usuario = pick(raw, 'usuario');
  return {
    id: str(pick(raw, 'idSolicitud', 'id')),
    usuarioId: str(pick(usuario, 'idUsuario') ?? pick(raw, 'idUsuario')),
    usuarioNombre: str(pick(usuario, 'nombreCompleto')),
    usuarioEmail: pick(usuario, 'correo'),
    nombreComercial: str(pick(usuario, 'nombreCompleto')),
    telefono: str(pick(raw, 'telefono') ?? pick(usuario, 'telefono')),
    motivo: '',
    dui: pick(raw, 'dui') ?? undefined,
    numeroWhatsapp: pick(raw, 'numeroWhatsapp') ?? undefined,
    estado: toRequestStatus(pick(raw, 'estado')),
    comentario: pick(raw, 'observaciones') ?? undefined,
    requisitosPendientes: pick(raw, 'requisitosPendientes') ?? undefined,
    creadoEn: str(pick(raw, 'fechaSolicitud'), new Date().toISOString()),
  };
}

const DOCUMENT_TYPE_LABEL: Record<string, string> = {
  DUI_FRENTE: 'DUI (frente)',
  DUI_REVERSO: 'DUI (reverso)',
  COMPROBANTE_PROPIEDAD: 'Comprobante de propiedad',
  OTRO: 'Otro',
};

/** DocumentoVerificacion del backend: son documentos del vendedor, no de una publicación. */
export function toDocument(raw: Json): LegalDocument {
  const s = upper(pick(raw, 'estadoRevision', 'estado'), 'PENDIENTE');
  const estado: DocumentStatus = s.startsWith('APROB') ? 'APROBADO' : s.startsWith('RECHAZ') ? 'RECHAZADO' : 'PENDIENTE';
  const tipo = str(pick(raw, 'tipoDocumento'), 'OTRO');
  const ruta = str(pick(raw, 'rutaDocumento'));
  return {
    id: str(pick(raw, 'idDocumento', 'id')),
    propiedadId: '',
    propiedadTitulo: DOCUMENT_TYPE_LABEL[tipo] ?? tipo,
    vendedorNombre: pick(pick(raw, 'vendedor'), 'nombre'),
    tipo: DOCUMENT_TYPE_LABEL[tipo] ?? tipo,
    nombreArchivo: ruta.split('/').pop() || 'archivo',
    estado,
    comentario: pick(raw, 'observaciones') ?? undefined,
    subidoEn: str(pick(raw, 'fechaEnvio'), new Date().toISOString()),
  };
}

/** RegistroAuditoria del backend. */
export function toAudit(raw: Json): AuditEntry {
  const actor = pick(raw, 'actor');
  const entidad = pick(raw, 'entidad');
  const detalle = pick(raw, 'detalle');
  const extra = detalle && Object.keys(detalle).length ? JSON.stringify(detalle) : '';
  return {
    id: str(pick(raw, 'idAuditoria', 'id')),
    fecha: str(pick(raw, 'fecha'), new Date().toISOString()),
    usuario: str(pick(actor, 'nombre') ?? pick(actor, 'idUsuario'), 'Sistema'),
    accion: str(pick(raw, 'accion')),
    detalle: [entidad ? `${entidad} #${pick(raw, 'idEntidad') ?? ''}` : '', extra].filter(Boolean).join(' ') || undefined,
  };
}

export const mapList = <T>(raw: Json, fn: (r: Json) => T): T[] => listOf(raw).map(fn);

/** Respuesta de POST /comparaciones -> { terrenos: [...], resumen: { menorPrecio: id, ... } }. */
export function toComparison(raw: Json): Comparison {
  const idOf = (v: unknown) => (v === undefined || v === null ? undefined : String(v));
  const r = pick(raw, 'resumen');
  return {
    propiedades: listOf(pick(raw, 'terrenos', 'propiedades') ?? []).map((t: Json) => {
      const op = upper(pick(t, 'tipoOperacion'), 'VENTA');
      const img = pick(t, 'portadaUrl');
      return {
        id: str(pick(t, 'idPublicacion', 'id')),
        titulo: str(pick(t, 'titulo'), 'Propiedad'),
        tipo: toPropertyType(pick(t, 'tipoPropiedad')),
        operacion: op === 'RENTA' ? 'RENTA' : 'VENTA',
        precio: num(pick(t, 'precio')) ?? 0,
        precioPorM2: num(pick(t, 'precioPorM2')) ?? 0,
        areaM2: num(pick(t, 'areaM2')) ?? 0,
        largoM: num(pick(t, 'largoM')),
        anchoM: num(pick(t, 'anchoM')),
        habitaciones: num(pick(t, 'habitaciones')),
        banos: num(pick(t, 'banos')),
        areaConstruidaM2: num(pick(t, 'areaConstruidaM2')),
        tipoTerreno: pick(t, 'tipoTerreno') ?? undefined,
        caracteristicas: pick(t, 'caracteristicas') ?? undefined,
        departamento: str(pick(t, 'departamento')),
        municipio: str(pick(t, 'municipio')),
        imagen: img ? absoluteUrl(String(img)) : undefined,
        disponible: pick(t, 'disponible') !== false,
      };
    }),
    resumen: r
      ? {
          menorPrecio: idOf(pick(r, 'menorPrecio')),
          mayorArea: idOf(pick(r, 'mayorArea')),
          menorPrecioPorM2: idOf(pick(r, 'menorPrecioPorM2')),
          masHabitaciones: idOf(pick(r, 'masHabitaciones')),
          mayorAreaConstruida: idOf(pick(r, 'mayorAreaConstruida')),
        }
      : null,
  };
}

/** Lista de fotografías (respuesta de POST /publicaciones/:id/fotografias). */
export function toPhotos(raw: Json): PropertyPhoto[] {
  return readPhotos({ fotografias: Array.isArray(raw) ? raw : listOf(raw) }) ?? [];
}
