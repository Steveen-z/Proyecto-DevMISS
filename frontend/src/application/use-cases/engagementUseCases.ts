import type { FavoritesRepository, NotificationRepository } from '@/domain/repositories/EngagementRepositories';

export class FavoritesUseCases {
  constructor(private readonly repo: FavoritesRepository) {}

  list() {
    return this.repo.list();
  }

  toggle(propertyId: string) {
    return this.repo.toggle(propertyId);
  }
}

export class NotificationUseCases {
  constructor(private readonly repo: NotificationRepository) {}

  list(options: { soloNoLeidas?: boolean; page?: number; limit?: number } = {}) {
    return this.repo.list({ page: 1, limit: 20, ...options });
  }

  unreadCount() {
    return this.repo.unreadCount();
  }

  markRead(id: string) {
    return this.repo.markRead(id);
  }

  markAllRead() {
    return this.repo.markAllRead();
  }
}
