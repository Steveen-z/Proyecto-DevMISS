'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  MODERATION_LABEL,
  PROPERTY_STATUS_LABEL,
  PROPERTY_TYPE_LABEL,
  type ModerationStatus,
  type PropertyStatus,
} from '@/domain/entities/Property';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { EmptyState, Loading, StatCard } from '@/presentation/components/ui/Feedback';
import { SafeImage } from '@/presentation/components/ui/SafeImage';
import { StatusBadge } from '@/presentation/components/ui/StatusBadge';
import { useAsync } from '@/presentation/hooks/useAsync';
import { cx, errorMessage, formatDate, formatPriceUSD } from '@/presentation/utils/format';

type Filter = 'TODAS' | ModerationStatus;

export default function SellerListingsPage() {
  return (
    <RequireRole roles={['VENDEDOR']}>
      <SellerListings />
    </RequireRole>
  );
}

function SellerListings() {
  const { data, loading, error, reload } = useAsync(() => useCases.getMyProperties.execute());
  const [filter, setFilter] = useState<Filter>('TODAS');
  const [actionError, setActionError] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);
  useEffect(() => setIsNew(new URLSearchParams(window.location.search).has('nueva')), []);

  const list = data ?? [];
  const shown = filter === 'TODAS' ? list : list.filter((p) => p.moderacion === filter);
  const count = (m: ModerationStatus) => list.filter((p) => p.moderacion === m).length;

  async function changeAvailability(id: string, estado: PropertyStatus) {
    setActionError(null);
    try {
      await useCases.changeAvailability.execute(id, estado);
      await reload();
    } catch (e) {
      setActionError(errorMessage(e));
    }
  }

  return (
    <PanelShell
      title="Mis publicaciones"
      description="Tus propiedades, su estado de revisión y su disponibilidad."
    >
      {isNew && (
        <div className="alert alert--info">
          ¡Listo! Tu publicación quedó <strong>en revisión</strong>. Aparecerá en el catálogo cuando el administrador la apruebe.
        </div>
      )}
      {(error || actionError) && <div className="alert alert--error">{error ?? actionError}</div>}

      {loading ? (
        <Loading />
      ) : (
        <>
          <div className="stats">
            <StatCard value={list.length} label="Total" />
            <StatCard value={count('APROBADA')} label="Publicadas" />
            <StatCard value={count('PENDIENTE')} label="En revisión" />
            <StatCard value={count('RECHAZADA')} label="Rechazadas" />
          </div>

          <div className="tabs" role="tablist">
            {(['TODAS', 'APROBADA', 'PENDIENTE', 'RECHAZADA'] as Filter[]).map((f) => (
              <button key={f} role="tab" aria-selected={filter === f} className={cx('tab', filter === f && 'is-active')} onClick={() => setFilter(f)}>
                {f === 'TODAS' ? 'Todas' : MODERATION_LABEL[f]}
              </button>
            ))}
          </div>

          {shown.length === 0 ? (
            <EmptyState title="No hay publicaciones aquí" action={{ href: '/publicar', label: 'Publicar propiedad' }} />
          ) : (
            <div className="list">
              {shown.map((p) => (
                <article key={p.id} className="listing-row">
                  <SafeImage src={p.imagenes[0]} alt="" className="listing-row__img" />
                  <div className="listing-row__info">
                    <div className="listing-row__top">
                      <Link href={`/propiedades/${p.id}`} className="item-card__title">
                        {p.titulo}
                      </Link>
                      <StatusBadge value={p.moderacion} label={MODERATION_LABEL[p.moderacion]} />
                    </div>
                    <p className="muted small">
                      {PROPERTY_TYPE_LABEL[p.tipo]} · {p.ubicacion.municipio}, {p.ubicacion.departamento} · {p.codigo} · Publicada el {formatDate(p.creadoEn)}
                    </p>
                    <p className="listing-row__price">{formatPriceUSD(p.precio)}</p>
                    {p.moderacion === 'RECHAZADA' && p.motivoRechazo && (
                      <p className="alert alert--error small">Motivo del rechazo: {p.motivoRechazo}</p>
                    )}
                  </div>
                  <div className="listing-row__actions">
                    <label className="field field--inline">
                      <span>Disponibilidad</span>
                      <select
                        value={p.estado}
                        disabled={p.moderacion !== 'APROBADA'}
                        onChange={(e) => changeAvailability(p.id, e.target.value as PropertyStatus)}
                      >
                        {(Object.keys(PROPERTY_STATUS_LABEL) as PropertyStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {PROPERTY_STATUS_LABEL[s]}
                          </option>
                        ))}
                      </select>
                    </label>
                    {p.moderacion !== 'RECHAZADA' && p.estado !== 'VENDIDA' && (
                      <Link href={`/vendedor/publicaciones/${p.id}/editar`} className="btn btn--teal btn--sm">
                        Editar
                      </Link>
                    )}
                    <Link href={`/propiedades/${p.id}`} className="btn btn--purple btn--sm">
                      Ver
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </PanelShell>
  );
}
