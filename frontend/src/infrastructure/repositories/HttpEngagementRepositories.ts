import type { AppNotification, NotificationKind, NotificationPage } from '@/domain/entities/Notification';
import type { FavoritesRepository, NotificationRepository } from '@/domain/repositories/EngagementRepositories';
import { apiRequest } from '../http/apiClient';
import { endpoints } from '../http/endpoints';

// El JSON del backend se lee de forma defensiva.
type Json = any; // eslint-disable-line

const KINDS: NotificationKind[] = ['BAJA_PRECIO', 'SUBIDA_PRECIO', 'CAMBIO_ESTADO'];

function toNotification(n: Json): AppNotification {
  const tipo = String(n?.tipo ?? '').toUpperCase() as NotificationKind;
  return {
    id: String(n.idNotificacion ?? n.id),
    tipo: KINDS.includes(tipo) ? tipo : 'OTRO',
    titulo: String(n.titulo ?? ''),
    mensaje: String(n.mensaje ?? ''),
    propiedadId: n.idPublicacion === null || n.idPublicacion === undefined ? undefined : String(n.idPublicacion),
    creadaEn: String(n.fechaCreacion ?? ''),
    leida: !!n.leida,
  };
}

/** GET /favoritos (FavoritoVista[]) y POST /favoritos/:id/alternar -> { agregado }. */
export class HttpFavoritesRepository implements FavoritesRepository {
  async list(): Promise<string[]> {
    const raw = await apiRequest<Json>(endpoints.favorites.list);
    const items: Json[] = Array.isArray(raw) ? raw : (raw?.items ?? []);
    return items.map((f) => String(f.idPublicacion));
  }

  async toggle(propertyId: string): Promise<boolean> {
    const r = await apiRequest<{ agregado: boolean }>(endpoints.favorites.toggle(propertyId), { method: 'POST' });
    return !!r.agregado;
  }
}

export class HttpNotificationRepository implements NotificationRepository {
  async list({ soloNoLeidas = false, page = 1, limit = 20 }): Promise<NotificationPage> {
    const raw = await apiRequest<Json>(endpoints.notifications.list, {
      query: { soloNoLeidas: soloNoLeidas ? 'true' : undefined, page, limit },
    });
    return {
      items: (raw?.items ?? []).map(toNotification),
      total: Number(raw?.total ?? 0),
      noLeidas: Number(raw?.noLeidas ?? 0),
    };
  }

  async unreadCount(): Promise<number> {
    const r = await apiRequest<{ noLeidas: number }>(endpoints.notifications.unreadCount);
    return Number(r.noLeidas ?? 0);
  }

  async markRead(id: string): Promise<void> {
    await apiRequest(endpoints.notifications.markRead(id), { method: 'PATCH' });
  }

  async markAllRead(): Promise<void> {
    await apiRequest(endpoints.notifications.markAllRead, { method: 'PATCH' });
  }
}
