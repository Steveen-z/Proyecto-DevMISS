'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import type { ComparedProperty, ComparisonSummary } from '@/domain/entities/Comparison';
import { PROPERTY_TYPE_LABEL } from '@/domain/entities/Property';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { Loading } from '@/presentation/components/ui/Feedback';
import { SafeImage } from '@/presentation/components/ui/SafeImage';
import { useAsync } from '@/presentation/hooks/useAsync';
import { cx, formatPriceUSD } from '@/presentation/utils/format';

export default function ComparePage() {
  return (
    <RequireRole roles={['CLIENTE', 'VENDEDOR']}>
      <Suspense fallback={<Loading />}>
        <Compare />
      </Suspense>
    </RequireRole>
  );
}

const m2 = (n?: number) => (n === undefined ? '—' : `${n.toLocaleString('es-SV')} m²`);
const metros = (n?: number) => (n === undefined ? '—' : `${n.toLocaleString('es-SV')} m`);
const texto = (s?: string) => (s && s.trim() ? s : '—');

interface Row {
  label: string;
  value: (p: ComparedProperty) => string;
  /** Aspecto del resumen en el que destaca un inmueble. */
  best?: keyof ComparisonSummary;
  onlyHouses?: boolean;
}

const ROWS: Row[] = [
  { label: 'Precio', value: (p) => formatPriceUSD(p.precio), best: 'menorPrecio' },
  { label: 'Precio por m²', value: (p) => (p.precioPorM2 ? formatPriceUSD(p.precioPorM2) : '—'), best: 'menorPrecioPorM2' },
  { label: 'Área del terreno', value: (p) => m2(p.areaM2), best: 'mayorArea' },
  { label: 'Área construida', value: (p) => m2(p.areaConstruidaM2), best: 'mayorAreaConstruida', onlyHouses: true },
  { label: 'Habitaciones', value: (p) => (p.habitaciones === undefined ? '—' : String(p.habitaciones)), best: 'masHabitaciones', onlyHouses: true },
  { label: 'Baños', value: (p) => (p.banos === undefined ? '—' : String(p.banos)), onlyHouses: true },
  { label: 'Largo × ancho', value: (p) => (p.largoM || p.anchoM ? `${metros(p.largoM)} × ${metros(p.anchoM)}` : '—') },
  { label: 'Ubicación', value: (p) => [p.municipio, p.departamento].filter(Boolean).join(', ') || '—' },
  { label: 'Tipo de terreno', value: (p) => texto(p.tipoTerreno) },
  { label: 'Características', value: (p) => texto(p.caracteristicas) },
];

const BEST_LABEL: Record<keyof ComparisonSummary, string> = {
  menorPrecio: 'Menor precio',
  menorPrecioPorM2: 'Mejor precio por m²',
  mayorArea: 'Mayor área',
  mayorAreaConstruida: 'Más construcción',
  masHabitaciones: 'Más habitaciones',
};

function Compare() {
  const params = useSearchParams();
  const ids = (params.get('ids') ?? '').split(',').filter(Boolean);
  const { data, loading, error } = useAsync(() => useCases.compareProperties.execute(ids), [ids.join(',')]);

  const back = (
    <Link href="/cliente/guardadas" className="btn btn--outline btn--sm">
      Volver a guardadas
    </Link>
  );

  if (loading)
    return (
      <PanelShell title="Comparar propiedades" actions={back}>
        <Loading text="Preparando la comparación…" />
      </PanelShell>
    );

  if (error || !data)
    return (
      <PanelShell title="Comparar propiedades" actions={back}>
        <div className="alert alert--error">{error ?? 'No se pudo comparar.'}</div>
      </PanelShell>
    );

  const props = data.propiedades;
  const isHouses = props.every((p) => p.tipo === 'CASA');
  const rows = ROWS.filter((r) => !r.onlyHouses || isHouses);
  const resumen = data.resumen ?? {};
  const badges = (id: string) =>
    (Object.keys(BEST_LABEL) as (keyof ComparisonSummary)[]).filter((k) => resumen[k] === id).map((k) => BEST_LABEL[k]);

  return (
    <PanelShell
      title="Comparar propiedades"
      description={`${props.length} ${PROPERTY_TYPE_LABEL[props[0]?.tipo ?? 'TERRENO'].toLowerCase()}s lado a lado. Lo destacado es lo mejor en cada aspecto.`}
      actions={back}
    >
      <div className="table-wrap compare-table-wrap">
        <table className="table compare-table">
          <thead>
            <tr>
              <th scope="col" className="compare-table__corner">
                <span className="sr-only">Aspecto</span>
              </th>
              {props.map((p) => (
                <th key={p.id} scope="col">
                  <Link href={`/propiedades/${p.id}`} className="compare-head">
                    <SafeImage src={p.imagen} alt="" className="compare-head__img" />
                    <span className="compare-head__title">{p.titulo}</span>
                  </Link>
                  {!p.disponible && <span className="badge badge--muted compare-head__badge">Ya no disponible</span>}
                  <div className="compare-head__wins">
                    {badges(p.id).map((b) => (
                      <span key={b} className="compare-win">
                        {b}
                      </span>
                    ))}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                {props.map((p) => (
                  <td key={p.id} className={cx(r.best && resumen[r.best] === p.id && 'is-best')}>
                    {r.value(p)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PanelShell>
  );
}
