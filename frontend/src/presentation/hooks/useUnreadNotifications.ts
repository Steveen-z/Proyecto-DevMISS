'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useCases } from '@/infrastructure/di/container';
import { useAuth } from '@/presentation/context/AuthContext';

/** Cada cuánto se revisa si hay avisos nuevos mientras la pestaña está abierta. */
const INTERVALO_MS = 60_000;

/** Contador de no leídas compartido (campana del encabezado y página de notificaciones). */
let unread = 0;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => unread;

export function setUnreadCount(n: number) {
  unread = Math.max(0, n);
  listeners.forEach((l) => l());
}

export async function refreshUnreadCount() {
  try {
    setUnreadCount(await useCases.notifications.unreadCount());
  } catch {
    /* sin conexión o sesión vencida: se reintenta en el siguiente ciclo */
  }
}

/** Solo compradores y vendedores reciben avisos; el administrador no. */
export function useUnreadNotifications() {
  const { user } = useAuth();
  const count = useSyncExternalStore(subscribe, snapshot, () => 0);
  const enabled = !!user && user.rol !== 'ADMIN';

  useEffect(() => {
    if (!enabled) {
      setUnreadCount(0);
      return;
    }
    void refreshUnreadCount();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refreshUnreadCount();
    }, INTERVALO_MS);
    const onFocus = () => void refreshUnreadCount();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [enabled, user?.id]);

  return { count, enabled };
}
