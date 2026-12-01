'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useRef, useState } from 'react';
import { ValidationError } from '@/application/use-cases/propertyUseCases';
import { MAX_FOTOS, PROPERTY_TYPE_LABEL, type Property } from '@/domain/entities/Property';
import { esPropia } from '@/domain/services/permissions';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { Loading } from '@/presentation/components/ui/Feedback';
import { IconPlus, IconX } from '@/presentation/components/ui/Icons';
import { SafeImage } from '@/presentation/components/ui/SafeImage';
import { useAuth } from '@/presentation/context/AuthContext';
import { useAsync } from '@/presentation/hooks/useAsync';
import { cx, errorMessage, formatPriceUSD } from '@/presentation/utils/format';

export default function EditPropertyPage() {
  return (
    <RequireRole roles={['VENDEDOR']}>
      <EditProperty />
    </RequireRole>
  );
}

/** Mensaje de error de un formulario: el primer campo inválido o el error del backend. */
const firstError = (e: unknown) => (e instanceof ValidationError ? Object.values(e.fields)[0] : errorMessage(e));

function EditProperty() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { data: p, loading, error, reload } = useAsync(() => useCases.getPropertyDetail.execute(id), [id]);

  const back = (
    <Link href="/vendedor/publicaciones" className="btn btn--outline btn--sm">
      Volver a mis publicaciones
    </Link>
  );

  if (loading && !p)
    return (
      <PanelShell title="Editar publicación" actions={back}>
        <Loading />
      </PanelShell>
    );

  if (error || !p || !esPropia(user, p))
    return (
      <PanelShell title="Editar publicación" actions={back}>
        <div className="alert alert--error">{error ?? 'No encontramos esta publicación entre las tuyas.'}</div>
      </PanelShell>
    );

  const bloqueada = p.moderacion === 'RECHAZADA' || p.estado === 'VENDIDA';

  return (
    <PanelShell title="Editar publicación" description={`${p.titulo} · ${p.codigo}`} actions={back}>
      {bloqueada ? (
        <div className="alert alert--info">Una publicación vendida, rentada o rechazada ya no se puede editar.</div>
      ) : (
        <div className="edit-stack">
          <InfoForm property={p} onSaved={reload} />
          <PriceForm property={p} onSaved={reload} />
          <PhotosForm property={p} onChanged={reload} />
          <LockedDetails property={p} />
        </div>
      )}
    </PanelShell>
  );
}

function InfoForm({ property: p, onSaved }: { property: Property; onSaved: () => Promise<void> }) {
  const [titulo, setTitulo] = useState(p.titulo);
  const [descripcion, setDescripcion] = useState(p.descripcion);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const changed = titulo.trim() !== p.titulo || descripcion.trim() !== p.descripcion;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      await useCases.editMyProperty.updateInfo(p.id, {
        ...(titulo.trim() !== p.titulo ? { titulo } : {}),
        ...(descripcion.trim() !== p.descripcion ? { descripcion } : {}),
      });
      await onSaved();
      setMsg({ ok: true, text: 'Cambios guardados.' });
    } catch (ex) {
      setMsg({ ok: false, text: firstError(ex) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="panel edit-section" onSubmit={save}>
      <h2 className="box-title">Título y descripción</h2>
      <label className="field">
        <span>Título</span>
        <input value={titulo} maxLength={180} onChange={(e) => setTitulo(e.target.value)} required minLength={5} />
      </label>
      <label className="field">
        <span>Descripción</span>
        <textarea rows={6} value={descripcion} maxLength={10000} onChange={(e) => setDescripcion(e.target.value)} required minLength={10} />
      </label>
      {msg && <div className={cx('alert', msg.ok ? 'alert--success' : 'alert--error')}>{msg.text}</div>}
      <div className="edit-section__actions">
        <button className="btn btn--teal btn--sm" disabled={!changed || saving}>
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  );
}

function PriceForm({ property: p, onSaved }: { property: Property; onSaved: () => Promise<void> }) {
  const [precio, setPrecio] = useState(String(p.precio));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const nuevo = Number(precio);
  const changed = Number.isFinite(nuevo) && nuevo !== p.precio;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      const r = await useCases.editMyProperty.updatePrice(p.id, nuevo);
      await onSaved();
      const avisos =
        r.precioNuevo < r.precioAnterior && r.clientesNotificados > 0
          ? ` Avisamos de la baja a ${r.clientesNotificados} ${r.clientesNotificados === 1 ? 'persona que la guardó' : 'personas que la guardaron'}.`
          : '';
      setMsg({ ok: true, text: `Precio actualizado de ${formatPriceUSD(r.precioAnterior)} a ${formatPriceUSD(r.precioNuevo)}.${avisos}` });
    } catch (ex) {
      setMsg({ ok: false, text: firstError(ex) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="panel edit-section" onSubmit={save}>
      <h2 className="box-title">Precio</h2>
      <p className="muted small">
        Precio actual: <strong>{formatPriceUSD(p.precio)}</strong>. Cada cambio queda en el historial de precios, y si lo bajas se avisa a
        quienes guardaron la propiedad.
      </p>
      <label className="field">
        <span>Nuevo precio (USD)</span>
        <input type="number" inputMode="decimal" min={0.01} step={0.01} value={precio} onChange={(e) => setPrecio(e.target.value)} required />
      </label>
      {msg && <div className={cx('alert', msg.ok ? 'alert--success' : 'alert--error')}>{msg.text}</div>}
      <div className="edit-section__actions">
        <button className="btn btn--teal btn--sm" disabled={!changed || saving}>
          {saving ? 'Guardando…' : 'Cambiar precio'}
        </button>
      </div>
    </form>
  );
}

function PhotosForm({ property: p, onChanged }: { property: Property; onChanged: () => Promise<void> }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const fotos = p.fotos ?? p.imagenes.map((url, i) => ({ id: String(i), url, portada: i === 0 }));
  const libres = MAX_FOTOS - fotos.length;

  async function run(label: string, action: () => Promise<void>) {
    setErr(null);
    setBusy(label);
    try {
      await action();
      await onChanged();
    } catch (ex) {
      setErr(firstError(ex));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="panel edit-section">
      <h2 className="box-title">Fotografías</h2>
      <p className="muted small">
        {fotos.length} de {MAX_FOTOS}. La portada es la que aparece en el catálogo. Debe quedar al menos una foto.
      </p>
      <div className="photo-box__grid edit-photos">
        {fotos.map((f) => (
          <div key={f.id} className={cx('photo-thumb', f.portada && 'is-cover')}>
            <SafeImage src={f.url} alt={f.portada ? 'Portada' : 'Fotografía'} />
            {f.portada ? (
              <span className="photo-thumb__tag">Portada</span>
            ) : (
              <button
                type="button"
                className="photo-thumb__cover"
                disabled={!!busy}
                onClick={() => run('portada', () => useCases.editMyProperty.setCoverPhoto(p.id, f.id))}
              >
                Usar de portada
              </button>
            )}
            {fotos.length > 1 && (
              <button
                type="button"
                aria-label="Eliminar fotografía"
                disabled={!!busy}
                onClick={() => {
                  if (window.confirm('¿Eliminar esta fotografía? No se puede deshacer.')) {
                    void run('eliminar', () => useCases.editMyProperty.removePhoto(p.id, f.id));
                  }
                }}
              >
                <IconX size={12} />
              </button>
            )}
          </div>
        ))}
      </div>
      {err && <div className="alert alert--error mt">{err}</div>}
      <div className="edit-section__actions">
        <button type="button" className="btn btn--outline btn--sm" disabled={!!busy || libres <= 0} onClick={() => input.current?.click()}>
          <IconPlus size={14} /> {busy === 'subir' ? 'Subiendo fotos…' : 'Agregar fotografías'}
        </button>
        {busy && busy !== 'subir' && <span className="muted small">Guardando…</span>}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const picked = Array.from(e.target.files ?? []).slice(0, libres);
          e.target.value = '';
          if (picked.length) void run('subir', () => useCases.editMyProperty.addPhotos(p.id, picked));
        }}
      />
    </section>
  );
}

/** Lo que no se edita: cambiaría lo que el administrador aprobó y lo que comparan los compradores. */
function LockedDetails({ property: p }: { property: Property }) {
  const datos = [
    ['Tipo', PROPERTY_TYPE_LABEL[p.tipo]],
    ['Operación', p.operacion === 'RENTA' ? 'Renta' : 'Venta'],
    ['Ubicación', [p.ubicacion.colonia, p.ubicacion.municipio, p.ubicacion.departamento].filter(Boolean).join(', ')],
    ['Área', p.areaM2 !== undefined ? `${p.areaM2.toLocaleString('es-SV')} m²` : '—'],
    ...(p.tipo === 'CASA'
      ? [
          ['Habitaciones', p.habitaciones ?? '—'],
          ['Baños', p.banos ?? '—'],
        ]
      : []),
  ] as [string, string | number][];

  return (
    <section className="panel panel--soft edit-section">
      <h2 className="box-title">Datos que no se pueden editar</h2>
      <p className="muted small">
        La ubicación y los datos técnicos quedan fijos al publicar, porque son lo que revisó el administrador. Si hay un error, publica la
        propiedad de nuevo.
      </p>
      <dl className="locked-list">
        {datos.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
