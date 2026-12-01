'use client';

import Link from 'next/link';
import { PROPERTY_STATUS_LABEL, type Property } from '@/domain/entities/Property';
import { cx, formatPriceUSD } from '@/presentation/utils/format';
import { IconHeart, IconPin } from '../ui/Icons';
import { SafeImage } from '../ui/SafeImage';
import { rememberProperty } from '../../hooks/propertyCache';

interface Props {
  property: Property;
  favorite?: boolean;
  onToggleFavorite?: (id: string) => void;
}

export function PropertyCard({ property: p, favorite, onToggleFavorite }: Props) {
  const lugar = [p.ubicacion.colonia ?? p.ubicacion.municipio, p.ubicacion.departamento].filter(Boolean).join(', ');
  const specs = [
    p.habitaciones !== undefined && `${p.habitaciones} hab`,
    p.banos !== undefined && `${p.banos} ${p.banos === 1 ? 'baño' : 'baños'}`,
    p.areaM2 !== undefined && `${p.areaM2.toLocaleString('es-SV')} m²`,
  ].filter(Boolean) as string[];

  // El detalle se pinta al instante con estos datos mientras carga el resto.
  const remember = () => rememberProperty(p);

  return (
    <article className="card">
      <Link href={`/propiedades/${p.id}`} className="card__media" aria-label={`Ver ${p.titulo}`} onClick={remember}>
        <SafeImage src={p.imagenes[0]} alt={p.titulo} />
        <span className={cx('badge', p.estado !== 'DISPONIBLE' && 'badge--muted')}>{PROPERTY_STATUS_LABEL[p.estado]}</span>
      </Link>
      {onToggleFavorite && (
        <button
          type="button"
          className={cx('card__fav', favorite && 'is-active')}
          aria-pressed={favorite}
          aria-label={favorite ? 'Quitar de guardadas' : 'Guardar propiedad'}
          onClick={() => onToggleFavorite(p.id)}
        >
          <IconHeart size={16} filled={favorite} />
        </button>
      )}
      <div className="card__body">
        <Link href={`/propiedades/${p.id}`} className="card__title" onClick={remember}>
          {p.titulo}
        </Link>
        <Link href={`/propiedades/${p.id}/ubicacion`} className="card__place" title="Ver en el mapa">
          <IconPin size={14} /> {lugar}
        </Link>
        <p className="card__price">{formatPriceUSD(p.precio)}</p>
        {specs.length > 0 && <p className="card__specs">{specs.join(' • ')}</p>}
      </div>
    </article>
  );
}
