'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useMemo } from 'react';
import type { PropertyFilters, PropertyType } from '@/domain/entities/Property';
import { PropertyExplorer } from '@/presentation/components/property/PropertyExplorer';

const TIPOS: PropertyType[] = ['CASA', 'APARTAMENTO', 'TERRENO', 'LOTE'];

/** Lee la búsqueda que viene de Inicio ("Más filtros") para no volver a escribirla. */
function useFiltersFromUrl(): PropertyFilters | undefined {
  const params = useSearchParams();
  return useMemo(() => {
    const num = (k: string) => {
      const v = params.get(k);
      const n = v === null ? NaN : Number(v);
      return Number.isFinite(n) ? n : undefined;
    };
    const tipos = (params.get('tipos') ?? '')
      .split(',')
      .filter((t): t is PropertyType => TIPOS.includes(t as PropertyType));
    const f: PropertyFilters = {
      ubicacion: params.get('ubicacion') ?? undefined,
      departamento: params.get('departamento') ?? undefined,
      tipos: tipos.length ? tipos : undefined,
      precioMin: num('precioMin'),
      precioMax: num('precioMax'),
      habitaciones: num('habitaciones'),
    };
    return Object.values(f).some((v) => v !== undefined) ? f : undefined;
  }, [params]);
}

function Catalog() {
  const initial = useFiltersFromUrl();
  return <PropertyExplorer title="Todas las propiedades" initialFilters={initial} />;
}

export default function BuyPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1 className="page-hero__title">Propiedades en venta</h1>
          <p className="page-hero__lead">Casas, apartamentos, lotes y terrenos revisados por nuestro equipo antes de publicarse.</p>
        </div>
      </section>
      <Suspense fallback={<div className="page-loading">Cargando…</div>}>
        <Catalog />
      </Suspense>
    </>
  );
}
