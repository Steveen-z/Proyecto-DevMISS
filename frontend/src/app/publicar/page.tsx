'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ValidationError } from '@/application/use-cases/propertyUseCases';
import {
  OPERATION_LABEL,
  PROPERTY_TYPE_LABEL,
  type GeoPoint,
  type OperationType,
  type PropertyType, MAX_FOTOS } from '@/domain/entities/Property';
import { EL_SALVADOR_CENTER } from '@/domain/services/geo';
import { useCases } from '@/infrastructure/di/container';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { LocationPicker } from '@/presentation/components/map';
import { IconImage, IconPlus, IconX } from '@/presentation/components/ui/Icons';
import { centroDepartamento, DEPARTAMENTOS } from '@/presentation/data/elSalvador';
import { errorMessage } from '@/presentation/utils/format';

const EMPTY = {
  titulo: '',
  tipo: '' as PropertyType | '',
  operacion: 'VENTA' as OperationType,
  precio: '',
  ubicacion: '',
  departamento: '',
  habitaciones: '',
  banos: '',
  areaM2: '',
  areaConstruidaM2: '',
  descripcion: '',
  referencia: '',
};

export default function PublishPage() {
  return (
    <RequireRole roles={['VENDEDOR']}>
      <PublishForm />
    </RequireRole>
  );
}

function PublishForm() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState(EMPTY);
  const [files, setFiles] = useState<File[]>([]);
  const [documento, setDocumento] = useState<File | null>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [point, setPoint] = useState<GeoPoint | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  const set = (k: keyof typeof EMPTY) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const needsRooms = form.tipo === 'CASA';
  const mapCenter = centroDepartamento(form.departamento) ?? EL_SALVADOR_CENTER;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setFormError(null);

    if (!point) {
      setErrors({ mapa: 'Haz clic en el mapa para marcar la ubicación exacta de la propiedad.' });
      return;
    }

    const [municipio, ...rest] = form.ubicacion.split(',').map((s) => s.trim());
    setSubmitting(true);
    try {
      const created = await useCases.publishProperty.execute({
        titulo: form.titulo.trim(),
        descripcion: form.descripcion.trim(),
        tipo: form.tipo as PropertyType,
        operacion: form.operacion,
        precio: Number(form.precio.replace(/[$,\s]/g, '')),
        habitaciones: form.habitaciones ? Number(form.habitaciones) : undefined,
        banos: form.banos ? Number(form.banos) : undefined,
        areaM2: form.areaM2 ? Number(form.areaM2) : undefined,
        areaConstruidaM2: form.areaConstruidaM2 ? Number(form.areaConstruidaM2) : undefined,
        imagenes: files,
        documento: documento ?? undefined,
        ubicacion: {
          ...point,
          departamento: form.departamento,
          municipio: municipio ?? '',
          colonia: rest.join(', ') || undefined,
          direccion: form.ubicacion.trim() || undefined,
          referencia: form.referencia.trim() || undefined,
        },
      });
      void created;
      router.push('/vendedor/publicaciones?nueva=1');
    } catch (err) {
      if (err instanceof ValidationError) setErrors(err.fields);
      else setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const err = (k: string) => errors[k] && <small className="field-error">{errors[k]}</small>;

  return (
    <div className="container section">
      <div className="panel panel--wide">
        <h1 className="page-title">Publica tu propiedad</h1>
        <p className="muted">Completa los datos para que otros puedan encontrarla. Tu publicación aparece en el catálogo en cuanto la publicas; un administrador puede retirarla si no cumple las normas.</p>

        {formError && <div className="alert alert--error">{formError}</div>}
        {Object.keys(errors).length > 0 && (
          <div className="alert alert--error">Revisa los campos marcados.</div>
        )}

        <form onSubmit={onSubmit} noValidate>
          <div className="form-grid">
            <label className="field">
              <span>Título</span>
              <input placeholder="Ej. Casa en Colonia Molino" value={form.titulo} onChange={set('titulo')} aria-invalid={!!errors.titulo} />
              {err('titulo')}
            </label>

            <label className="field">
              <span>Tipo de propiedad</span>
              <select value={form.tipo} onChange={set('tipo')} aria-invalid={!!errors.tipo}>
                <option value="">Casa / Terreno / Lote</option>
                {(Object.keys(PROPERTY_TYPE_LABEL) as PropertyType[]).map((t) => (
                  <option key={t} value={t}>
                    {PROPERTY_TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
              {err('tipo')}
            </label>

            <label className="field">
              <span>Operación</span>
              <select value={form.operacion} onChange={set('operacion')} aria-invalid={!!errors.operacion}>
                {(Object.keys(OPERATION_LABEL) as OperationType[]).map((o) => (
                  <option key={o} value={o}>
                    {OPERATION_LABEL[o]}
                  </option>
                ))}
              </select>
              {err('operacion')}
            </label>

            <label className="field">
              <span>Precio</span>
              <input inputMode="decimal" placeholder="$ 0.00" value={form.precio} onChange={set('precio')} aria-invalid={!!errors.precio} />
              {err('precio')}
            </label>

            <label className="field">
              <span>Departamento</span>
              <select value={form.departamento} onChange={set('departamento')} aria-invalid={!!errors.departamento}>
                <option value="">Selecciona un departamento</option>
                {DEPARTAMENTOS.map((d) => (
                  <option key={d.nombre} value={d.nombre}>
                    {d.nombre}
                  </option>
                ))}
              </select>
              {err('departamento')}
            </label>

            <label className="field field--full">
              <span>Ubicación</span>
              <input
                placeholder="Municipio, colonia (ej. San Miguel Centro, Colonia Molino)"
                value={form.ubicacion}
                onChange={set('ubicacion')}
                aria-invalid={!!errors.ubicacion}
              />
              {err('ubicacion')}
            </label>

            {needsRooms && (
              <>
                <label className="field">
                  <span>Habitaciones</span>
                  <input type="number" min={0} placeholder="Cantidad" value={form.habitaciones} onChange={set('habitaciones')} aria-invalid={!!errors.habitaciones} />
                  {err('habitaciones')}
                </label>
                <label className="field">
                  <span>Baños</span>
                  <input type="number" min={0} placeholder="Cantidad" value={form.banos} onChange={set('banos')} aria-invalid={!!errors.banos} />
                  {err('banos')}
                </label>
                <label className="field">
                  <span>Área construida (m²)</span>
                  <input type="number" min={0} placeholder="Ej. 120" value={form.areaConstruidaM2} onChange={set('areaConstruidaM2')} aria-invalid={!!errors.areaConstruidaM2} />
                  {err('areaConstruidaM2')}
                </label>
              </>
            )}

            <label className="field">
              <span>Área del terreno (m²)</span>
              <input type="number" min={0} placeholder="Ej. 200" value={form.areaM2} onChange={set('areaM2')} aria-invalid={!!errors.areaM2} />
              {err('areaM2')}
            </label>

            <label className="field">
              <span>Referencia</span>
              <input placeholder="Ej. Cerca de comercios y vías principales" value={form.referencia} onChange={set('referencia')} />
            </label>

            <label className="field field--full">
              <span>Descripción</span>
              <textarea rows={3} placeholder="Describe la propiedad: espacios, servicios, estado…" value={form.descripcion} onChange={set('descripcion')} aria-invalid={!!errors.descripcion} />
              {err('descripcion')}
            </label>
          </div>

          <div className="field field--full">
            <span>Ubicación en el mapa</span>
            <p className="muted small">Haz clic en el mapa para colocar el marcador; puedes arrastrarlo para ajustarlo.</p>
            <div className="map-frame map-frame--small" aria-invalid={!!errors.mapa}>
              <LocationPicker value={point} center={mapCenter} zoom={form.departamento ? 12 : 8} onChange={setPoint} />
            </div>
            {point && (
              <small className="muted">
                Lat {point.lat.toFixed(5)}, Lng {point.lng.toFixed(5)}
              </small>
            )}
            {err('mapa')}
          </div>

          <div className="field field--full">
            <span>Documento legal (escritura o solvencia)</span>
            <p className="muted small">Opcional, pero agiliza la verificación. PDF o imagen, máximo 10 MB. Sólo lo ve el administrador.</p>
            <input
              type="file"
              accept="application/pdf,image/*"
              onChange={(e) => setDocumento(e.target.files?.[0] ?? null)}
              aria-invalid={!!errors.documento}
            />
            {documento && <small className="muted">{documento.name}</small>}
            {err('documento')}
          </div>

          <div className="publish-actions">
            <div className="photo-box">
              <button type="button" className="photo-box__add" onClick={() => fileInput.current?.click()}>
                <IconPlus size={14} /> Agregar fotografías de la propiedad
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  const picked = Array.from(e.target.files ?? []);
                  setFiles((prev) => [...prev, ...picked].slice(0, MAX_FOTOS));
                  e.target.value = '';
                }}
              />
              {previews.length > 0 ? (
                <div className="photo-box__grid">
                  {previews.map((src, i) => (
                    <div key={src} className="photo-thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`Fotografía ${i + 1}`} />
                      <button
                        type="button"
                        aria-label="Quitar fotografía"
                        onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                      >
                        <IconX size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="photo-box__hint">
                  <IconImage size={16} /> Hasta {MAX_FOTOS} fotografías (JPG o PNG)
                </p>
              )}
              {err('imagenes')}
            </div>

            <button type="submit" className="btn btn--teal btn--wide" disabled={submitting}>
              {submitting ? 'Publicando…' : 'Publicar propiedad'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
