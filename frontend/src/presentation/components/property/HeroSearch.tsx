'use client';

import { useState } from 'react';
import { PROPERTY_TYPE_LABEL, type PropertyFilters, type PropertyType } from '@/domain/entities/Property';
import { IconDollar, IconHome, IconPin, IconSearch } from '../ui/Icons';

const PRECIOS = [25000, 50000, 100000, 150000, 250000, 500000];

/** Buscador de la portada: ubicación, tipo y precio máximo. */
export function HeroSearch({ onSearch }: { onSearch: (f: PropertyFilters) => void }) {
  const [ubicacion, setUbicacion] = useState('');
  const [tipo, setTipo] = useState<PropertyType | ''>('');
  const [precioMax, setPrecioMax] = useState('');

  return (
    <form
      className="hero-search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch({
          ubicacion: ubicacion.trim() || undefined,
          tipos: tipo ? [tipo] : undefined,
          precioMax: precioMax ? Number(precioMax) : undefined,
        });
      }}
    >
      <label className="hero-search__field hero-search__field--grow">
        <IconPin size={17} />
        <input
          value={ubicacion}
          onChange={(e) => setUbicacion(e.target.value)}
          placeholder="Ubicación (ej. San Miguel, San Salvador)"
          aria-label="Ubicación"
        />
      </label>
      <label className="hero-search__field">
        <IconHome size={17} />
        <select value={tipo} onChange={(e) => setTipo(e.target.value as PropertyType | '')} aria-label="Tipo de propiedad">
          <option value="">Tipo de propiedad</option>
          {(Object.keys(PROPERTY_TYPE_LABEL) as PropertyType[]).map((t) => (
            <option key={t} value={t}>
              {PROPERTY_TYPE_LABEL[t]}
            </option>
          ))}
        </select>
      </label>
      <label className="hero-search__field">
        <IconDollar size={17} />
        <select value={precioMax} onChange={(e) => setPrecioMax(e.target.value)} aria-label="Precio máximo">
          <option value="">Precio máximo</option>
          {PRECIOS.map((p) => (
            <option key={p} value={p}>
              Hasta ${p.toLocaleString('en-US')}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="btn btn--teal">
        <IconSearch size={17} /> Buscar
      </button>
    </form>
  );
}
