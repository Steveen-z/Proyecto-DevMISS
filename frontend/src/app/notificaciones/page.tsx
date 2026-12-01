'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { AppNotification, NotificationKind } from '@/domain/entities/Notification';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { EmptyState, Loading } from '@/presentation/components/ui/Feedback';
import { useAsync } from '@/presentation/hooks/useAsync';
import { refreshUnreadCount, setUnreadCount } from '@/presentation/hooks/useUnreadNotifications';
import { cx, errorMessage, formatDateTime } from '@/presentation/utils/format';

export default function NotificationsPage() {
  return (
    <RequireRole roles={['CLIENTE', 'VENDEDOR']}>
      <Notifications />
    </RequireRole>
  );
}

const KIND_LABEL: Record<NotificationKind, string> = {
  BAJA_PRECIO: 'Bajó de precio',
  SUBIDA_PRECIO: 'Subió de precio',
  CAMBIO_ESTADO: 'Cambió de estado',
  OTRO: 'Aviso',
};

const KIND_ICON: Record<NotificationKind, string> = {
  BAJA_PRECIO: '↓',
  SUBIDA_PRECIO: '↑',
  CAMBIO_ESTADO: '●',
  OTRO: 'i',
};

type Filter = 'TODAS' | 'NO_LEIDAS';

function Notifications() {
  const [filter, setFilter] = useState<Filter>('TODAS');
  const [error, setError] = useState<string | null>(null);
  const { data, loading, error: loadError, setData } = useAsync(async () => {
    const page = await useCases.notifications.list({ soloNoLeidas: filter === 'NO_LEIDAS', limit: 50 });
    setUnreadCount(page.noLeidas);
    return page;
  }, [filter]);

  const items = data?.items ?? [];
  const noLeidas = data?.noLeidas ?? 0;

  function markLocal(ids: string[] | 'all') {
    setData((d) =>
      d
        ? {
            ...d,
            items: d.items.map((n) => (ids === 'all' || ids.includes(n.id) ? { ...n, leida: true } : n)),
            noLeidas: ids === 'all' ? 0 : Math.max(0, d.noLeidas - d.items.filter((n) => ids.includes(n.id) && !n.leida).length),
          }
        : d,
    );
  }

  async function markRead(n: AppNotification) {
    if (n.leida) return;
    markLocal([n.id]);
    setUnreadCount(noLeidas - 1);
    try {
      await useCases.notifications.markRead(n.id);
    } catch (e) {
      setError(errorMessage(e));
      void refreshUnreadCount();
    }
  }

  async function markAll() {
    setError(null);
    markLocal('all');
    setUnreadCount(0);
    try {
      await useCases.notifications.markAllRead();
    } catch (e) {
      setError(errorMessage(e));
      void refreshUnreadCount();
    }
  }

  return (
    <PanelShell
      title="Notificaciones"
      description="Te avisamos cuando una propiedad que guardaste cambia de precio o de estado."
      actions={
        noLeidas > 0 ? (
          <button type="button" className="btn btn--outline btn--sm" onClick={markAll}>
            Marcar todas como leídas
          </button>
        ) : undefined
      }
    >
      <div className="tabs" role="tablist">
        {(['TODAS', 'NO_LEIDAS'] as Filter[]).map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={cx('tab', filter === f && 'is-active')} onClick={() => setFilter(f)}>
            {f === 'TODAS' ? 'Todas' : `Sin leer${noLeidas ? ` (${noLeidas})` : ''}`}
          </button>
        ))}
      </div>

      {(error || loadError) && <div className="alert alert--error">{error ?? loadError}</div>}

      {loading ? (
        <Loading />
      ) : !items.length ? (
        <EmptyState
          title={filter === 'NO_LEIDAS' ? 'No tienes avisos sin leer' : 'Aún no tienes notificaciones'}
          text="Guarda propiedades con el corazón y te avisaremos aquí si cambian de precio, se venden o vuelven a estar disponibles."
          action={{ href: '/comprar', label: 'Explorar propiedades' }}
        />
      ) : (
        <ul className="notif-list">
          {items.map((n) => (
            <li key={n.id} className={cx('notif', !n.leida && 'is-unread', `notif--${n.tipo.toLowerCase()}`)}>
              <span className="notif__icon" aria-hidden>
                {KIND_ICON[n.tipo]}
              </span>
              <div className="notif__body">
                <p className="notif__meta">
                  <span className="notif__kind">{KIND_LABEL[n.tipo]}</span> · {formatDateTime(n.creadaEn)}
                  {!n.leida && <span className="sr-only"> · sin leer</span>}
                </p>
                <p className="notif__title">{n.titulo}</p>
                <p className="notif__text">{n.mensaje}</p>
                <div className="notif__actions">
                  {n.propiedadId && (
                    <Link href={`/propiedades/${n.propiedadId}`} className="btn btn--purple btn--sm" onClick={() => void markRead(n)}>
                      Ver propiedad
                    </Link>
                  )}
                  {!n.leida && (
                    <button type="button" className="btn btn--outline btn--sm" onClick={() => void markRead(n)}>
                      Marcar como leída
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PanelShell>
  );
}
