import type { NotificationPage } from '../entities/Notification';

/**
 * Propiedades guardadas (corazón). Viven en el backend para que el sistema pueda avisar
 * cuando cambian de precio o de estado.
 */
export interface FavoritesRepository {
  /** Ids de las propiedades guardadas por el usuario. */
  list(): Promise<string[]>;
  /** Guarda o quita; devuelve true si quedó guardada. */
  toggle(propertyId: string): Promise<boolean>;
}

/** Avisos al usuario (cambios de precio o de estado de lo que guardó, moderación, etc.). */
export interface NotificationRepository {
  list(options: { soloNoLeidas?: boolean; page?: number; limit?: number }): Promise<NotificationPage>;
  unreadCount(): Promise<number>;
  markRead(id: string): Promise<void>;
  markAllRead(): Promise<void>;
}
