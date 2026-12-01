'use client';

import Link from 'next/link';
import { useState } from 'react';
import { comparisonBlocker, MAX_COMPARAR, MIN_COMPARAR } from '@/domain/entities/Comparison';
import type { Property } from '@/domain/entities/Property';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { PropertyCard } from '@/presentation/components/property/PropertyCard';
import { EmptyState, Loading } from '@/presentation/components/ui/Feedback';
import { useAsync } from '@/presentation/hooks/useAsync';
import { useFavorites } from '@/presentation/hooks/useFavorites';
import { cx } from '@/presentation/utils/format';

export default function SavedPage() {
  return (
    <RequireRole roles={['CLIENTE', 'VENDEDOR']}>
      <Saved />
    </RequireRole>
  );
}

function Saved() {
  const fav = useFavorites();
  const [selected, setSelected] = useState<string[]>([]);
  const { data, loading, error } = useAsync(
    async () => {
      // Una guardada que ya no existe no debe tumbar toda la lista.
      const list = await Promise.all(fav.ids.map((id) => useCases.getPropertyDetail.execute(id).catch(() => null)));
      return list.filter((p): p is Property => !!p);
    },
    [fav.ids.join(',')],
  );

  const list = data ?? [];
  const chosen = selected.map((id) => list.find((p) => p.id === id)).filter((p): p is Property => !!p);
  const canCompare = list.length >= MIN_COMPARAR;

  function toggleSelected(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function removeFavorite(id: string) {
    setSelected((prev) => prev.filter((x) => x !== id));
    fav.toggle(id);
  }

  return (
    <PanelShell title="Propiedades guardadas" description="Las propiedades que marcaste con el corazón para verlas después.">
      {error && <div className="alert alert--error">{error}</div>}
      {loading || !fav.loaded ? (
        <Loading />
      ) : !list.length ? (
        <EmptyState
          title="Aún no guardas propiedades"
          text="Toca el corazón de cualquier propiedad del catálogo para guardarla aquí."
          action={{ href: '/', label: 'Explorar propiedades' }}
        />
      ) : (
        <>
          {canCompare && (
            <p className="muted small compare-hint">
              Marca de {MIN_COMPARAR} a {MAX_COMPARAR} propiedades del mismo tipo para compararlas lado a lado.
            </p>
          )}
          <div className="grid grid--2">
            {list.map((p) => {
              const isOn = selected.includes(p.id);
              const blocker = isOn ? null : comparisonBlocker(chosen, p);
              return (
                <div key={p.id} className={cx('compare-pick', isOn && 'is-selected')}>
                  <PropertyCard property={p} favorite onToggleFavorite={removeFavorite} />
                  {canCompare && (
                    <label className={cx('compare-pick__toggle', blocker && 'is-disabled')}>
                      <input type="checkbox" checked={isOn} disabled={!!blocker} onChange={() => toggleSelected(p.id)} />
                      <span>{blocker ?? 'Comparar'}</span>
                    </label>
                  )}
                </div>
              );
            })}
          </div>

          {chosen.length > 0 && (
            <div className="compare-bar" role="region" aria-label="Propiedades para comparar">
              <span>
                <strong>{chosen.length}</strong> de {MAX_COMPARAR} seleccionadas
                {chosen.length < MIN_COMPARAR && <span className="muted"> · elige al menos {MIN_COMPARAR}</span>}
              </span>
              <div className="compare-bar__actions">
                <button type="button" className="btn btn--outline btn--sm" onClick={() => setSelected([])}>
                  Limpiar
                </button>
                {chosen.length >= MIN_COMPARAR ? (
                  <Link href={`/cliente/guardadas/comparar?ids=${chosen.map((p) => p.id).join(',')}`} className="btn btn--teal btn--sm">
                    Comparar
                  </Link>
                ) : (
                  <button type="button" className="btn btn--teal btn--sm" disabled>
                    Comparar
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </PanelShell>
  );
}
