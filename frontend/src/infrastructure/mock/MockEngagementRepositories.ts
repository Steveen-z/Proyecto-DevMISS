import type { AppNotification, NotificationPage } from '@/domain/entities/Notification';
import type { FavoritesRepository, NotificationRepository } from '@/domain/repositories/EngagementRepositories';
import { delay, requireUser } from './MockDb';

/** En modo de prueba cada usuario guarda sus favoritos y avisos en el navegador. */
const read = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* noop */
  }
};

export class MockFavoritesRepository implements FavoritesRepository {
  private key = () => `inmobisv.mock.favoritos.${requireUser().id}`;

  async list(): Promise<string[]> {
    await delay(80);
    return read<string[]>(this.key(), []);
  }

  async toggle(propertyId: string): Promise<boolean> {
    await delay(80);
    const ids = read<string[]>(this.key(), []);
    const agregado = !ids.includes(propertyId);
    write(this.key(), agregado ? [...ids, propertyId] : ids.filter((x) => x !== propertyId));
    return agregado;
  }
}

export class MockNotificationRepository implements NotificationRepository {
  private key = () => `inmobisv.mock.notificaciones.${requireUser().id}`;

  async list({ soloNoLeidas = false }): Promise<NotificationPage> {
    await delay(80);
    const all = read<AppNotification[]>(this.key(), []);
    const items = soloNoLeidas ? all.filter((n) => !n.leida) : all;
    return { items, total: items.length, noLeidas: all.filter((n) => !n.leida).length };
  }

  async unreadCount(): Promise<number> {
    return read<AppNotification[]>(this.key(), []).filter((n) => !n.leida).length;
  }

  async markRead(id: string): Promise<void> {
    write(this.key(), read<AppNotification[]>(this.key(), []).map((n) => (n.id === id ? { ...n, leida: true } : n)));
  }

  async markAllRead(): Promise<void> {
    write(this.key(), read<AppNotification[]>(this.key(), []).map((n) => ({ ...n, leida: true })));
  }
}
