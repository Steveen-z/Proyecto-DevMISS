'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { ValidationError } from '@/application/use-cases/propertyUseCases';
import {
  MODERATION_LABEL,
  PROPERTY_STATUS_LABEL,
  PROPERTY_TYPE_LABEL,
  type Property,
} from '@/domain/entities/Property';
import type { User } from '@/domain/entities/User';
import { can } from '@/domain/services/permissions';
import { useCases } from '@/infrastructure/di/container';
import { IconArea, IconBath, IconBed, IconHeart } from '@/presentation/components/ui/Icons';
import { SafeImage } from '@/presentation/components/ui/SafeImage';
import { StatusBadge } from '@/presentation/components/ui/StatusBadge';
import { useAuth } from '@/presentation/context/AuthContext';
import { useFavorites } from '@/presentation/hooks/useFavorites';
import { useProperty } from '@/presentation/hooks/useProperty';
import { ROLE_UI } from '@/presentation/roles/roleConfig';
import { cx, errorMessage, formatPriceUSD } from '@/presentation/utils/format';

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { property: p, loading, error } = useProperty(id);
  const { user } = useAuth();
  const fav = useFavorites();
  const [active, setActive] = useState(0);

  if (loading) return <div className="page-loading">Cargando propiedad…</div>;
  if (error || !p)
    return (
      <div className="container section">
        <div className="empty">
          <h3>{error ?? 'Propiedad no encontrada'}</h3>
          <Link href="/" className="btn btn--teal">
            Volver al inicio
          </Link>
        </div>
      </div>
    );

  const main = p.imagenes[active] ?? p.imagenes[0];
  const thumbs = p.imagenes.map((src, i) => ({ src, i })).filter(({ i }) => i !== active).slice(0, 4);
  const lugar = [p.ubicacion.municipio, p.ubicacion.departamento].filter(Boolean).join(', ');
  const isOwner = !!user && user.id === p.vendedorId;
  const canSave = !user || can(user, 'guardarFavoritos');

  return (
    <div className="container section detail">
      {(isOwner || user?.rol === 'ADMIN') && p.moderacion !== 'APROBADA' && (
        <div className={cx('alert', p.moderacion === 'RECHAZADA' ? 'alert--error' : 'alert--info')}>
          Esta publicación está <strong>{MODERATION_LABEL[p.moderacion].toLowerCase()}</strong> y no aparece en el catálogo.
          {p.motivoRechazo && <> Motivo: {p.motivoRechazo}</>}
        </div>
      )}

      <div className="detail__head">
        <div>
          <h1 className="page-title">{p.titulo}</h1>
          <p className="muted small">
            {lugar}, El Salvador · Código {p.codigo}
          </p>
        </div>
        {canSave && (
          <button
            type="button"
            className={cx('icon-btn icon-btn--outline', fav.isFavorite(p.id) && 'is-active')}
            onClick={() => (user ? fav.toggle(p.id) : (window.location.href = `/login?next=/propiedades/${p.id}`))}
            aria-pressed={fav.isFavorite(p.id)}
            aria-label="Guardar propiedad"
          >
            <IconHeart size={18} filled={fav.isFavorite(p.id)} />
          </button>
        )}
      </div>

      <div className={cx('gallery', thumbs.length === 0 && 'gallery--single')}>
        <SafeImage className="gallery__main" src={main} alt={p.titulo} loading="eager" />
        {thumbs.length > 0 && (
          <div className="gallery__thumbs">
            {thumbs.map(({ src, i }) => (
              <button key={i} type="button" onClick={() => setActive(i)} aria-label={`Ver foto ${i + 1}`}>
                <SafeImage src={src} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="detail__info">
        <section className="panel panel--soft">
          <h2 className="box-title">Descripción</h2>
          <p>{p.descripcion || 'Sin descripción.'}</p>
          <ul className="features">
            <li>{PROPERTY_TYPE_LABEL[p.tipo]}</li>
            <li>{PROPERTY_STATUS_LABEL[p.estado]}</li>
            {p.habitaciones !== undefined && (
              <li>
                <IconBed size={15} /> {p.habitaciones} habitaciones
              </li>
            )}
            {p.banos !== undefined && (
              <li>
                <IconBath size={15} /> {p.banos} baños
              </li>
            )}
            {p.areaM2 !== undefined && (
              <li>
                <IconArea size={15} /> {p.areaM2.toLocaleString('es-SV')} m²
              </li>
            )}
          </ul>
          {p.vendedorNombre && <p className="small muted mt">Publicado por {p.vendedorNombre}</p>}
        </section>

        <aside className="price-box">
          <p className="price-box__value">{formatPriceUSD(p.precio)}</p>
          <p className="muted small">Precio de venta</p>
          <ContactArea property={p} user={user} isOwner={isOwner} />
        </aside>
      </div>
    </div>
  );
}

/** Lo que ve cada rol en la caja de precio. */
function ContactArea({ property: p, user, isOwner }: { property: Property; user: User | null; isOwner: boolean }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState(`Hola, me interesa “${p.titulo}” (${p.codigo}). ¿Podemos agendar una visita?`);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const location = (
    <Link href={`/propiedades/${p.id}/ubicacion`} className="btn btn--purple">
      Ver ubicación
    </Link>
  );

  // Visitante: invitar a iniciar sesión
  if (!user)
    return (
      <>
        <div className="price-box__actions">
          <Link href={`/login?next=/propiedades/${p.id}`} className="btn btn--teal">
            Contactar
          </Link>
          {location}
        </div>
        <p className="small muted mt">Inicia sesión como cliente para escribirle al vendedor.</p>
      </>
    );

  // Vendedor dueño de la publicación
  if (isOwner)
    return (
      <>
        <div className="role-note">
          <StatusBadge value={p.moderacion} label={MODERATION_LABEL[p.moderacion]} />
          <span>Es tu publicación.</span>
        </div>
        <div className="price-box__actions">
          <Link href="/vendedor/consultas" className="btn btn--teal">
            Ver consultas
          </Link>
          {location}
        </div>
      </>
    );

  // Administrador
  if (user.rol === 'ADMIN')
    return (
      <>
        <div className="role-note">
          <StatusBadge value={p.moderacion} label={MODERATION_LABEL[p.moderacion]} />
          <span>{ROLE_UI.ADMIN.detailHint}</span>
        </div>
        <div className="price-box__actions">
          <Link href="/admin/publicaciones" className="btn btn--teal">
            Ir a moderación
          </Link>
          {location}
        </div>
      </>
    );

  // Otro vendedor
  if (!can(user, 'enviarConsulta'))
    return (
      <>
        <div className="price-box__actions">{location}</div>
        <p className="small muted mt">Las consultas las envían las cuentas de cliente.</p>
      </>
    );

  // Cliente
  async function send(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSending(true);
    try {
      await useCases.sendInquiry.execute(p.id, msg);
      setSent(true);
    } catch (ex) {
      setErr(ex instanceof ValidationError ? Object.values(ex.fields)[0] : errorMessage(ex));
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div className="price-box__actions">
        <button type="button" className="btn btn--teal" onClick={() => setOpen((v) => !v)}>
          Contactar
        </button>
        {location}
      </div>
      {open &&
        (sent ? (
          <div className="contact-box">
            <p>
              ¡Mensaje enviado! Verás la respuesta del vendedor en <Link href="/cliente/consultas">Mis consultas</Link>.
            </p>
          </div>
        ) : (
          <form className="contact-box" onSubmit={send}>
            <p className="small">{ROLE_UI.CLIENTE.detailHint}</p>
            <textarea rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} aria-invalid={!!err} />
            {err && <small className="field-error">{err}</small>}
            <button className="btn btn--purple btn--sm" disabled={sending}>
              {sending ? 'Enviando…' : 'Enviar mensaje'}
            </button>
          </form>
        ))}
    </>
  );
}
