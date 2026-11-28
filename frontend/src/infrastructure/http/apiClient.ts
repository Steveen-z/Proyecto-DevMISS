import { config } from '../config';
import { tokenStorage } from '../storage/tokenStorage';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Query = Record<string, string | number | undefined | null>;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Query;
  body?: unknown;
  /** Token explícito; si no se pasa se usa el guardado (si existe). */
  token?: string | null;
}

export function buildUrl(path: string, query?: Query) {
  const url = new URL(config.apiUrl + path);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    });
  }
  return url.toString();
}

/** Extrae el mensaje de error con el formato estándar de NestJS. */
async function readError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (Array.isArray(data?.message)) return data.message.join('. ');
    if (typeof data?.message === 'string') return data.message;
  } catch {
    /* respuesta sin JSON */
  }
  if (res.status === 401) return 'Tu sesión expiró o las credenciales no son válidas.';
  if (res.status === 403) return 'Tu rol no tiene permiso para realizar esta acción.';
  if (res.status === 404) return 'Recurso no encontrado.';
  if (res.status === 429) return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
  return `Error del servidor (${res.status}).`;
}

/**
 * Cliente HTTP único.
 * - `credentials: 'include'` envía la cookie HttpOnly de sesión que crea el backend.
 * - Si el backend también devolviera un token, se envía como Bearer (compatibilidad).
 */
export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const token = opts.token === undefined ? tokenStorage.get() : opts.token;
  const headers: Record<string, string> = { Accept: 'application/json' };
  let body: BodyInit | undefined;

  if (opts.body instanceof FormData) {
    body = opts.body; // el navegador agrega el boundary del multipart
  } else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method: opts.method ?? 'GET',
      headers,
      body,
      credentials: 'include',
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Verifica que el backend esté activo.', 0);
  }

  if (!res.ok) throw new ApiError(await readError(res), res.status);
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
