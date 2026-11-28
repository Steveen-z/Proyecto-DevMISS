'use client';

import { useEffect, useState } from 'react';
import type { Property } from '@/domain/entities/Property';
import { useCases } from '@/infrastructure/di/container';
import { errorMessage } from '@/presentation/utils/format';

export function useProperty(id: string | undefined) {
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    useCases.getPropertyDetail
      .execute(id)
      .then((p) => {
        if (cancelled) return;
        setProperty(p);
        if (!p) setError('La propiedad no existe o ya no está disponible.');
      })
      .catch((e) => !cancelled && setError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  return { property, loading, error };
}
