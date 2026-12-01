'use client';

import { useEffect, useState } from 'react';
import type { Property } from '@/domain/entities/Property';
import { useCases } from '@/infrastructure/di/container';
import { errorMessage } from '@/presentation/utils/format';
import { cachedProperty, rememberProperty } from './propertyCache';

/**
 * Detalle de una propiedad. Si se llegó desde una tarjeta, se muestra de inmediato con
 * esos datos (`partial = true`) y se completa cuando responde el backend.
 */
export function useProperty(id: string | undefined) {
  const [property, setProperty] = useState<Property | null>(() => cachedProperty(id));
  const [partial, setPartial] = useState(() => cachedProperty(id) !== null);
  const [loading, setLoading] = useState(() => cachedProperty(id) === null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const previa = cachedProperty(id);
    setProperty(previa);
    setPartial(previa !== null);
    setLoading(previa === null);
    setError(null);
    useCases.getPropertyDetail
      .execute(id)
      .then((p) => {
        if (cancelled) return;
        setProperty(p);
        if (p) rememberProperty(p);
        else setError('La propiedad no existe o ya no está disponible.');
      })
      .catch((e) => !cancelled && setError(errorMessage(e)))
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        setPartial(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return { property, loading, partial, error };
}
