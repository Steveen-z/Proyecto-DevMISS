'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { can } from '@/domain/services/permissions';
import { useCases } from '@/infrastructure/di/container';
import { useAuth } from '@/presentation/context/AuthContext';

/** Clave donde versiones anteriores guardaban los favoritos solo en el navegador. */
const LEGACY_KEY = 'inmobisv.favoritos';

interface State {
  userId: string | null;
  ids: string[];
  loaded: boolean;
}

/**
 * Propiedades guardadas (corazón), compartidas por todos los componentes y guardadas en el
 * backend: así el sistema puede avisar cuando cambian de precio o de estado.
 */
let state: State = { userId: null, ids: [], loaded: false };
const listeners = new Set<() => void>();
const setState = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => state;

function readLegacy(): string[] {
  try {
    const ids = JSON.parse(window.localStorage.getItem(LEGACY_KEY) ?? '[]');
    return Array.isArray(ids) ? ids.map(String) : [];
  } catch {
    return [];
  }
}

async function load(userId: string) {
  try {
    let ids = await useCases.favorites.list();
    // Una sola vez: subir al backend lo que estaba guardado solo en este navegador.
    const pendientes = readLegacy().filter((id) => !ids.includes(id));
    for (const id of pendientes) {
      try {
        if (await useCases.favorites.toggle(id)) ids = [...ids, id];
      } catch {
        /* ya no está disponible o es propia: se descarta */
      }
    }
    try {
      window.localStorage.removeItem(LEGACY_KEY);
    } catch {
      /* noop */
    }
    if (state.userId === userId) setState({ ids, loaded: true });
  } catch {
    if (state.userId === userId) setState({ loaded: true });
  }
}

export function useFavorites() {
  const { user } = useAuth();
  const snap = useSyncExternalStore(subscribe, snapshot, snapshot);
  const userId = user && can(user, 'guardarFavoritos') ? user.id : null;

  useEffect(() => {
    if (state.userId === userId) return;
    setState({ userId, ids: [], loaded: userId === null });
    if (userId) void load(userId);
  }, [userId]);

  const toggle = useCallback(async (id: string) => {
    if (!state.userId) return;
    const before = state.ids;
    const was = before.includes(id);
    setState({ ids: was ? before.filter((x) => x !== id) : [...before, id] }); // optimista
    try {
      const agregado = await useCases.favorites.toggle(id);
      setState({ ids: agregado ? [...state.ids.filter((x) => x !== id), id] : state.ids.filter((x) => x !== id) });
    } catch {
      setState({ ids: before }); // p. ej. la publicación ya no está activa
    }
  }, []);

  return {
    ids: snap.ids,
    loaded: snap.loaded,
    isFavorite: (id: string) => snap.ids.includes(id),
    toggle,
  };
}
