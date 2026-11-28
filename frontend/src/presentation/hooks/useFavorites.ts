'use client';

import { useCallback, useEffect, useState } from 'react';

const KEY = 'inmobisv.favoritos';

/** Propiedades guardadas (corazón) en el navegador del usuario. */
export function useFavorites() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      setIds(JSON.parse(window.localStorage.getItem(KEY) ?? '[]'));
    } catch {
      setIds([]);
    }
  }, []);

  const toggle = useCallback((id: string) => {
    setIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* noop */
      }
      return next;
    });
  }, []);

  return { ids, isFavorite: (id: string) => ids.includes(id), toggle };
}
