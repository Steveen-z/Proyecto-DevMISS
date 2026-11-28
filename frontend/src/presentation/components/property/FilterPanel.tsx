'use client';

import { useEffect, useState } from 'react';
import { PROPERTY_TYPE_LABEL, type PropertyFilters, type PropertyType } from '@/domain/entities/Property';
import { DEPARTAMENTOS } from '@/presentation/data/elSalvador';
import { cx } from '@/presentation/utils/format';
import { IconPin } from '../ui/Icons';

interface Props {
  value: PropertyFilters;
  onApply: (filters: PropertyFilters) => void;
  onClear: () => void;
}

interface FormState {
  ubicacion: string;
  departamento: string;
  tipos: PropertyType[];
  precioMin: string;
  precioMax: string;
  habitaciones: string;
}

const TIPOS: { value: PropertyType; label: string }[] = [
  { value: 'CASA', label: 'Casas' },
  { value: 'APARTAMENTO', label: 'Apartamentos' },
  { value: 'TERRENO', label: 'Terrenos' },
  { value: 'LOTE', label: 'Lotes' },
];

const toForm = (f: PropertyFilters): FormState => ({
  ubicacion: f.ubicacion ?? f.texto ?? '',
  departamento: f.departamento ?? '',
  tipos: f.tipos ?? (f.tipo ? [f.tipo] : []),
  precioMin: f.precioMin?.toString() ?? '',
  precioMax: f.precioMax?.toString() ?? '',
  habitaciones: f.habitaciones?.toString() ?? '',
});

const toNumber = (s: string) => {
  const n = Number(s.replace(/[$,\s]/g, ''));
  return s.trim() === '' || !Number.isFinite(n) ? undefined : n;
};

export function FilterPanel({ value, onApply, onClear }: Props) {
  const [form, setForm] = useState<FormState>(toForm(value));
  useEffect(() => setForm(toForm(value)), [value]);

  const set = (k: Exclude<keyof FormState, 'tipos'>) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const toggleTipo = (t: PropertyType) =>
    setForm((f) => ({ ...f, tipos: f.tipos.includes(t) ? f.tipos.filter((x) => x !== t) : [...f.tipos, t] }));

  return (
    <aside className="filters" aria-label="Filtrar resultados">
      <h2 className="filters__title">Filtrar resultados</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onApply({
            ubicacion: form.ubicacion.trim() || undefined,
            departamento: form.departamento || undefined,
            tipos: form.tipos.length ? form.tipos : undefined,
            precioMin: toNumber(form.precioMin),
            precioMax: toNumber(form.precioMax),
            habitaciones: toNumber(form.habitaciones),
          });
        }}
      >
        <label className="field">
          <span>Ubicación</span>
          <div className="input-icon">
            <IconPin size={16} className="input-icon__lead" />
            <input value={form.ubicacion} onChange={set('ubicacion')} placeholder="Municipio o colonia" />
          </div>
        </label>

        <label className="field">
          <span>Departamento</span>
          <select value={form.departamento} onChange={set('departamento')}>
            <option value="">Todos los departamentos</option>
            {DEPARTAMENTOS.map((d) => (
              <option key={d.nombre} value={d.nombre}>
                {d.nombre}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="field field--plain">
          <legend>Tipo de propiedad</legend>
          <div className="chips">
            {TIPOS.map((t) => (
              <button
                key={t.value}
                type="button"
                className={cx('chip', form.tipos.includes(t.value) && 'is-active')}
                aria-pressed={form.tipos.includes(t.value)}
                onClick={() => toggleTipo(t.value)}
                title={PROPERTY_TYPE_LABEL[t.value]}
              >
                {t.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="field field--plain">
          <legend>Precio (USD)</legend>
          <div className="field-pair">
            <input inputMode="numeric" value={form.precioMin} onChange={set('precioMin')} placeholder="Mínimo" aria-label="Precio mínimo" />
            <input inputMode="numeric" value={form.precioMax} onChange={set('precioMax')} placeholder="Máximo" aria-label="Precio máximo" />
          </div>
        </fieldset>

        <label className="field">
          <span>Habitaciones</span>
          <select value={form.habitaciones} onChange={set('habitaciones')}>
            <option value="">Cualquiera</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} o más
              </option>
            ))}
          </select>
        </label>

        <button type="submit" className="btn btn--teal btn--block">
          Aplicar filtros
        </button>
        <button type="button" className="btn btn--link btn--block" onClick={onClear}>
          Limpiar filtros
        </button>
      </form>
    </aside>
  );
}
