'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ValidationError } from '@/application/use-cases/propertyUseCases';
import { MAX_FOTOS, PROPERTY_TYPE_LABEL, type CoverChoice, type Property } from '@/domain/entities/Property';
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

function EditProperty() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { data: p, loading, error, reload } = useAsync(() => useCases.getPropertyDetail.execute(id), [id]);
  // Vive fuera del formulario: el formulario se reinicia al recargar y perdería el aviso.
  const [notice, setNotice] = useState<Notice | null>(null);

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
        // key: al recargar tras guardar, el formulario arranca de nuevo con los datos guardados.
        <EditForm
          key={`${p.titulo}|${p.descripcion.length}|${p.precio}|${(p.fotos ?? []).map((f) => f.id + f.portada).join(',')}`}
          property={p}
          notice={notice}
          onNotice={setNotice}
          onSaved={reload}
        />
      )}
    </PanelShell>
  );
}

interface Notice {
  ok: boolean;
  text: string;
}

interface Tile {
  key: string;
  url: string;
  cover: CoverChoice;
}

/** Un solo formulario: título, descripción, precio y fotos se guardan con el mismo botón. */
function EditForm({
  property: p,
  notice,
  onNotice,
  onSaved,
}: {
  property: Property;
  notice: Notice | null;
  onNotice: (n: Notice | null) => void;
  onSaved: () => Promise<void>;
}) {
  const fotosActuales = useMemo(() => p.fotos ?? p.imagenes.map((url) => ({ id: url, url, portada: false })), [p]);
  const portadaInicial = fotosActuales.find((f) => f.portada) ?? fotosActuales[0];

  const [titulo, setTitulo] = useState(p.titulo);
  const [descripcion, setDescripcion] = useState(p.descripcion);
  const [precio, setPrecio] = useState(String(p.precio));
  const [removed, setRemoved] = useState<string[]>([]);
  const [newPhotos, setNewPhotos] = useState<File[]>([]);
  const [cover, setCover] = useState<CoverChoice | null>(portadaInicial ? { kind: 'existing', id: portadaInicial.id } : null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const input = useRef<HTMLInputElement>(null);

  // Vista previa de las fotos nuevas (se liberan al cambiar la lista o salir).
  const previews = useMemo(() => newPhotos.map((f) => URL.createObjectURL(f)), [newPhotos]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const draft = {
    titulo,
    descripcion,
    precio: Number(precio),
    removedPhotoIds: removed,
    newPhotos,
    cover,
  };
  const dirty = useCases.editMyProperty.hasChanges(p, draft);

  const tiles: Tile[] = [
    ...fotosActuales.filter((f) => !removed.includes(f.id)).map((f) => ({ key: f.id, url: f.url, cover: { kind: 'existing', id: f.id } as CoverChoice })),
    ...previews.map((url, i) => ({ key: url, url, cover: { kind: 'new', index: i } as CoverChoice })),
  ];
  const libres = MAX_FOTOS - tiles.length;
  // Si se quita la portada, pasa a ser la primera foto que queda.
  const coverOrFirst = cover && tiles.some((t) => isCoverOf(cover, t.cover)) ? cover : (tiles[0]?.cover ?? null);

  function removeTile(t: Tile) {
    if (t.cover.kind === 'existing') {
      const photoId = t.cover.id;
      setRemoved((r) => [...r, photoId]);
    } else {
      const index = t.cover.index;
      setNewPhotos((list) => list.filter((_, i) => i !== index));
      // Los índices de las nuevas posteriores bajan una posición.
      setCover((c) => (c?.kind === 'new' ? (c.index === index ? null : c.index > index ? { kind: 'new', index: c.index - 1 } : c) : c));
    }
  }

  function reset() {
    setTitulo(p.titulo);
    setDescripcion(p.descripcion);
    setPrecio(String(p.precio));
    setRemoved([]);
    setNewPhotos([]);
    setCover(portadaInicial ? { kind: 'existing', id: portadaInicial.id } : null);
    setErrors({});
    onNotice(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    onNotice(null);
    setSaving(true);
    try {
      const { priceChange } = await useCases.editMyProperty.save(p, { ...draft, cover: coverOrFirst });
      const avisos =
        priceChange && priceChange.precioNuevo < priceChange.precioAnterior && priceChange.clientesNotificados > 0
          ? ` Avisamos de la baja de precio a ${priceChange.clientesNotificados} ${priceChange.clientesNotificados === 1 ? 'persona' : 'personas'}.`
          : '';
      onNotice({ ok: true, text: `Cambios guardados.${avisos}` });
      await onSaved();
    } catch (ex) {
      if (ex instanceof ValidationError) {
        setErrors(ex.fields);
      } else {
        onNotice({ ok: false, text: errorMessage(ex) });
        // Lo que sí se guardó ya está en el servidor: recargar para no repetirlo.
        await onSaved();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="edit-stack" onSubmit={save} noValidate>
      <section className="panel edit-section">
        <h2 className="box-title">Título y descripción</h2>
        <label className="field">
          <span>Título</span>
          <input value={titulo} maxLength={180} onChange={(e) => setTitulo(e.target.value)} aria-invalid={!!errors.titulo} />
          {errors.titulo && <small className="field-error">{errors.titulo}</small>}
        </label>
        <label className="field">
          <span>Descripción</span>
          <textarea rows={6} value={descripcion} maxLength={10000} onChange={(e) => setDescripcion(e.target.value)} aria-invalid={!!errors.descripcion} />
          {errors.descripcion && <small className="field-error">{errors.descripcion}</small>}
        </label>
      </section>

      <section className="panel edit-section">
        <h2 className="box-title">Precio</h2>
        <p className="muted small">
          Precio actual: <strong>{formatPriceUSD(p.precio)}</strong>. Cada cambio queda en el historial de precios, y si lo bajas se avisa a
          quienes guardaron la propiedad.
        </p>
        <label className="field">
          <span>Precio (USD)</span>
          <input type="number" inputMode="decimal" min={0.01} step={0.01} value={precio} onChange={(e) => setPrecio(e.target.value)} aria-invalid={!!errors.precio} />
          {errors.precio && <small className="field-error">{errors.precio}</small>}
        </label>
      </section>

      <section className="panel edit-section">
        <h2 className="box-title">Fotografías</h2>
        <p className="muted small">
          {tiles.length} de {MAX_FOTOS}. La portada es la que aparece en el catálogo. Debe quedar al menos una foto. Los cambios se aplican al
          guardar.
        </p>
        <div className="photo-box__grid edit-photos">
          {tiles.map((t) => {
            const portada = coverOrFirst ? isCoverOf(coverOrFirst, t.cover) : false;
            return (
              <div key={t.key} className={cx('photo-thumb', portada && 'is-cover', t.cover.kind === 'new' && 'is-new')}>
                <SafeImage src={t.url} alt={portada ? 'Portada' : 'Fotografía'} />
                {portada ? (
                  <span className="photo-thumb__tag">Portada</span>
                ) : (
                  <button type="button" className="photo-thumb__cover" onClick={() => setCover(t.cover)}>
                    Usar de portada
                  </button>
                )}
                {tiles.length > 1 && (
                  <button type="button" aria-label="Quitar fotografía" onClick={() => removeTile(t)}>
                    <IconX size={12} />
                  </button>
                )}
                {t.cover.kind === 'new' && <span className="photo-thumb__new">Nueva</span>}
              </div>
            );
          })}
        </div>
        {errors.fotos && <small className="field-error">{errors.fotos}</small>}
        <div className="edit-section__actions">
          <button type="button" className="btn btn--outline btn--sm" disabled={libres <= 0} onClick={() => input.current?.click()}>
            <IconPlus size={14} /> Agregar fotografías
          </button>
          {libres <= 0 && <span className="muted small">Llegaste al máximo de {MAX_FOTOS} fotos.</span>}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
            e.target.value = '';
            setNewPhotos((list) => [...list, ...picked].slice(0, list.length + Math.max(0, libres)));
          }}
        />
      </section>

      <LockedDetails property={p} />

      <div className="edit-save">
        {notice && (
          <div className={cx('alert', notice.ok ? 'alert--success' : 'alert--error')} role="status">
            {notice.text}
          </div>
        )}
        <div className="edit-section__actions">
          <button type="submit" className="btn btn--teal" disabled={!dirty || saving}>
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
          <button type="button" className="btn btn--outline" disabled={!dirty || saving} onClick={reset}>
            Descartar cambios
          </button>
        </div>
      </div>
    </form>
  );
}

function isCoverOf(a: CoverChoice, b: CoverChoice) {
  return a.kind === 'existing' ? b.kind === 'existing' && a.id === b.id : b.kind === 'new' && a.index === b.index;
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
