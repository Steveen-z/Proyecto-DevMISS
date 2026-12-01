'use client';

import Link from 'next/link';
import { useUnreadNotifications } from '@/presentation/hooks/useUnreadNotifications';
import { IconBell } from '../ui/Icons';

/** Campana del encabezado con el número de avisos sin leer. */
export function NotificationBell() {
  const { count, enabled } = useUnreadNotifications();
  if (!enabled) return null;
  const label = count > 0 ? `Notificaciones, ${count} sin leer` : 'Notificaciones';
  return (
    <Link href="/notificaciones" className="bell" aria-label={label} title={label}>
      <IconBell size={18} />
      {count > 0 && <span className="bell__badge">{count > 99 ? '99+' : count}</span>}
    </Link>
  );
}
