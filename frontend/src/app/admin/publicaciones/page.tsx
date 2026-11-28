'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MODERATION_LABEL, PROPERTY_TYPE_LABEL, type ModerationStatus } from '@/domain/entities/Property';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { DecisionButtons } from '@/presentation/components/ui/DecisionButtons';
import { EmptyState, Loading } from '@/presentation/components/ui/Feedback';
import { SafeImage } from '@/presentation/components/ui/SafeImage';
import { StatusBadge } from '@/presentation/components/ui/StatusBadge';
import { useAsync } from '@/presentation/hooks/useAsync';
import { cx, formatDate, formatPriceUSD } from '@/presentation/utils/format';

type Filter = ModerationStatus | 'TODAS';

export default function ModerationPage() {
  return (
    <RequireRole roles={['ADMIN']}>
      <Moderation />
    </RequireRole>
  );
}

function Moderation() {
  const [filter, setFilter] = useState<Filter>('PENDIENTE');
  const { data, loading, error, reload } = useAsync(
    () => useCases.admin.listPublications(filter === 'TODAS' ? undefined : filter),
    [filter],
  );

  return (
    <PanelShell title="Moderar publicaciones" description="Revisa lo que publican los vendedores antes de que aparezca en el catálogo.">
      <div className="tabs" role="tablist">
        {(['PENDIENTE', 'APROBADA', 'RECHAZADA', 'TODAS'] as Filter[]).map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={cx('tab', filter === f && 'is-active')} onClick={() => setFilter(f)}>
            {f === 'TODAS' ? 'Todas' : f === 'PENDIENTE' ? 'Por revisar' : MODERATION_LABEL[f]}
          </button>
        ))}
      </div>
      {error && <div className="alert alert--error">{error}</div>}

      {loading ? (
        <Loading />
      ) : !data?.length ? (
        <EmptyState title={filter === 'PENDIENTE' ? 'No hay publicaciones por revisar' : 'Sin resultados'} />
      ) : (
        <div className="list">
          {data.map((p) => (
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
                  {PROPERTY_TYPE_LABEL[p.tipo]} · {p.ubicacion.municipio}, {p.ubicacion.departamento} · {p.codigo}
                </p>
                <p className="muted small">
                  Vendedor: <strong>{p.vendedorNombre ?? '—'}</strong> · {formatDate(p.creadoEn)}
                </p>
                <p className="listing-row__price">{formatPriceUSD(p.precio)}</p>
                {p.motivoRechazo && <p className="small muted">Motivo: {p.motivoRechazo}</p>}
              </div>
              <div className="listing-row__actions">
                {p.moderacion === 'PENDIENTE' ? (
                  <DecisionButtons
                    approveLabel="Aprobar"
                    rejectLabel="Rechazar"
                    reasonPlaceholder="Explica al vendedor qué debe corregir…"
                    onApprove={async () => {
                      await useCases.admin.moderate(p.id, 'APROBADA');
                      await reload();
                    }}
                    onReject={async (motivo) => {
                      await useCases.admin.moderate(p.id, 'RECHAZADA', motivo);
                      await reload();
                    }}
                  />
                ) : (
                  <Link href={`/propiedades/${p.id}`} className="btn btn--purple btn--sm">
                    Ver
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </PanelShell>
  );
}
