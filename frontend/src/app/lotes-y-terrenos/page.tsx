'use client';

import type { PropertyFilters } from '@/domain/entities/Property';
import { PropertyExplorer } from '@/presentation/components/property/PropertyExplorer';

const BASE: PropertyFilters = { tipos: ['LOTE', 'TERRENO'] };

export default function LandPage() {
  return (
    <>
      <section className="page-hero page-hero--land">
        <div className="container">
          <h1 className="page-hero__title">Lotes y terrenos</h1>
          <p className="page-hero__lead">Terrenos para construir, invertir o cultivar, con ubicación exacta en el mapa y área en metros cuadrados.</p>
        </div>
      </section>
      <PropertyExplorer title="Lotes y terrenos disponibles" baseFilters={BASE} />
    </>
  );
}
