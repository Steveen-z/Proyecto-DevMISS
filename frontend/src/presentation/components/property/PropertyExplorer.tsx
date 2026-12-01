'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  PROPERTY_TYPE_LABEL,
  type GeoPoint,
  type MapBounds,
  type Paginated,
  type Property,
  type PropertyFilters,
} from '@/domain/entities/Property';
import { can, esPropia } from '@/domain/services/permissions';
import { useCases } from '@/infrastructure/di/container';
import { useAuth } from '@/presentation/context/AuthContext';
import { centroDepartamento } from '@/presentation/data/elSalvador';
import { useFavorites } from '@/presentation/hooks/useFavorites';
import { cx, errorMessage, formatPrice } from '@/presentation/utils/format';
import { PropertiesMap } from '../map';
import { EmptyState } from '../ui/Feedback';
import { IconList, IconMap, IconTarget } from '../ui/Icons';
import { FilterPanel } from './FilterPanel';
import { Pagination } from './Pagination';
import { PropertyCard } from './PropertyCard';

type Mode = 'lista' | 'mapa' | 'cerca';

const PAGE_SIZE = 9;
const DEFAULT_POINT: GeoPoint = { lat: 13.4833, lng: -88.1833 }; // San Miguel

interface Props {
  title: string;
  description?: string;
  /** Filtros con los que arranca (ej. desde el buscador de la portada). */
  initialFilters?: PropertyFilters;
  /** Si se indica, "Limpiar filtros" vuelve a estos (ej. sólo lotes y terrenos). */
  baseFilters?: PropertyFilters;
  /**
   * Muestra el panel lateral de filtros. En Inicio va en false porque ahí se filtra
   * con el buscador de la portada (evita tener dos filtros iguales).
   */
  showFilters?: boolean;
  /** Se llama al quitar la búsqueda activa (sólo cuando no hay panel de filtros). */
  onClearSearch?: () => void;
}

/** Convierte los filtros en parámetros de URL para abrir /comprar con la misma búsqueda. */
export function filtersToQuery(f: PropertyFilters): string {
  const q = new URLSearchParams();
  if (f.ubicacion) q.set('ubicacion', f.ubicacion);
  if (f.departamento) q.set('departamento', f.departamento);
  if (f.tipos?.length) q.set('tipos', f.tipos.join(','));
  if (f.precioMin !== undefined) q.set('precioMin', String(f.precioMin));
  if (f.precioMax !== undefined) q.set('precioMax', String(f.precioMax));
  if (f.habitaciones !== undefined) q.set('habitaciones', String(f.habitaciones));
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** Texto corto de la búsqueda activa: "San Miguel · Casa · Hasta $100,000". */
function describe(f: PropertyFilters): string[] {
  return [
    f.ubicacion,
    f.departamento,
    f.tipos?.map((t) => PROPERTY_TYPE_LABEL[t]).join(', '),
    f.precioMin !== undefined ? `Desde ${formatPrice(f.precioMin)}` : undefined,
    f.precioMax !== undefined ? `Hasta ${formatPrice(f.precioMax)}` : undefined,
    f.habitaciones !== undefined ? `${f.habitaciones}+ habitaciones` : undefined,
  ].filter(Boolean) as string[];
}

/** Catálogo con filtros, listado, mapa y búsqueda por radio. Se usa en Inicio, Comprar y Lotes y Terrenos. */
export function PropertyExplorer({
  title,
  description,
  initialFilters,
  baseFilters = {},
  showFilters = true,
  onClearSearch,
}: Props) {
  const [mode, setMode] = useState<Mode>('lista');
  const [filters, setFilters] = useState<PropertyFilters>({ ...baseFilters, ...initialFilters });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Paginated<Property> | null>(null);
  const [mapItems, setMapItems] = useState<Property[]>([]);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [nearby, setNearby] = useState<{ center: GeoPoint; km: number } | null>(null);
  const [nearbyItems, setNearbyItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const fav = useFavorites();
  const { user } = useAuth();

  // Si cambian los filtros iniciales (nueva búsqueda desde la portada), se aplican.
  useEffect(() => {
    if (initialFilters) {
      setFilters({ ...baseFilters, ...initialFilters });
      setPage(1);
      setMode('lista');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFilters]);

  // Guardar favoritos: clientes y vendedores (no sus propias publicaciones). Visitantes van a iniciar sesión.
  const favHandler = !user
    ? () => {
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
      }
    : can(user, 'guardarFavoritos')
      ? fav.toggle
      : undefined;

  useEffect(() => {
    if (mode !== 'lista') return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    useCases.searchProperties
      .execute({ ...filters, page, limit: PAGE_SIZE })
      .then((r) => !cancelled && setResult(r))
      .catch((e) => !cancelled && setError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [filters, page, mode]);

  useEffect(() => {
    if (mode !== 'mapa' || !bounds) return;
    let cancelled = false;
    useCases.findInMapArea
      .execute(bounds, filters)
      .then((r) => !cancelled && setMapItems(r))
      .catch((e) => !cancelled && setError(errorMessage(e)));
    return () => {
      cancelled = true;
    };
  }, [bounds, filters, mode]);

  useEffect(() => {
    if (mode !== 'cerca' || !nearby) return;
    let cancelled = false;
    setLoading(true);
    useCases.findNearby
      .execute({ ...nearby.center, radioKm: nearby.km })
      .then((r) => !cancelled && setNearbyItems(r))
      .catch((e) => !cancelled && setError(errorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [nearby, mode]);

  const applyFilters = useCallback((f: PropertyFilters) => {
    setFilters(f);
    setPage(1);
  }, []);

  const startNearby = () => {
    setMode('cerca');
    setNotice(null);
    const km = nearby?.km ?? 10;
    if (!('geolocation' in navigator)) {
      setNearby({ center: DEFAULT_POINT, km });
      setNotice('Tu navegador no permite obtener la ubicación. Se usa San Miguel como referencia.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setNearby({ center: { lat: pos.coords.latitude, lng: pos.coords.longitude }, km }),
      () => {
        setNearby({ center: DEFAULT_POINT, km });
        setNotice('No se pudo obtener tu ubicación. Se usa San Miguel como referencia; haz clic en el mapa para cambiar el punto.');
      },
      { timeout: 8000 },
    );
  };

  const mapCenter = centroDepartamento(filters.departamento);
  const cards = (list: Property[]) =>
    list.map((p) => <PropertyCard key={p.id} property={p} favorite={fav.isFavorite(p.id)} onToggleFavorite={esPropia(user, p) ? undefined : favHandler} />);

  return (
    <section className="container section" id="propiedades">
      <div className="section__head">
        <div>
          <h2 className="section__title">{title}</h2>
          {description && <p className="muted">{description}</p>}
        </div>
        <div className="segmented" role="tablist" aria-label="Modo de vista">
          <button role="tab" aria-selected={mode === 'lista'} className={cx(mode === 'lista' && 'is-active')} onClick={() => setMode('lista')}>
            <IconList size={15} /> Listado
          </button>
          <button role="tab" aria-selected={mode === 'mapa'} className={cx(mode === 'mapa' && 'is-active')} onClick={() => setMode('mapa')}>
            <IconMap size={15} /> Mapa
          </button>
          <button role="tab" aria-selected={mode === 'cerca'} className={cx(mode === 'cerca' && 'is-active')} onClick={startNearby}>
            <IconTarget size={15} /> Cerca de mí
          </button>
        </div>
      </div>

      {!showFilters && (
        <div className="search-summary">
          {describe(filters).length > 0 ? (
            <>
              <span className="muted">Resultados para:</span>
              {describe(filters).map((d) => (
                <span key={d} className="search-summary__tag">
                  {d}
                </span>
              ))}
              <button
                type="button"
                className="btn btn--link btn--sm"
                onClick={() => {
                  setFilters({ ...baseFilters });
                  setPage(1);
                  onClearSearch?.();
                }}
              >
                Quitar búsqueda
              </button>
            </>
          ) : (
            <span className="muted">Usa el buscador de arriba o abre todos los filtros.</span>
          )}
          <Link href={`/comprar${filtersToQuery(filters)}`} className="btn btn--outline btn--sm search-summary__more">
            Más filtros
          </Link>
        </div>
      )}

      <div className={cx('layout-filters', !showFilters && 'layout-filters--full')}>
        {showFilters && (
          <FilterPanel
            value={filters}
            onApply={applyFilters}
            onClear={() => {
              setFilters({ ...baseFilters });
              setPage(1);
            }}
          />
        )}

        <div className="results">
          {error && <div className="alert alert--error">{error}</div>}

          {mode === 'lista' && (
            <>
              {result && (
                <p className="results__info">
                  {result.total === 1 ? '1 propiedad encontrada' : `${result.total} propiedades encontradas`}
                </p>
              )}
              {loading && !result ? (
                <div className="grid">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="card card--skeleton" />
                  ))}
                </div>
              ) : result && result.data.length === 0 ? (
                <EmptyState
                  title="No encontramos propiedades con esos filtros"
                  text="Prueba con otra zona, otro tipo de propiedad o un rango de precio más amplio."
                />
              ) : (
                <div className={cx('grid', loading && 'is-loading')}>{cards(result?.data ?? [])}</div>
              )}
              {result && <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />}
            </>
          )}

          {mode === 'mapa' && (
            <>
              <p className="results__info">
                Mueve o acerca el mapa: se muestran las propiedades visibles en el área ({mapItems.length}).
              </p>
              <div className="map-frame">
                <PropertiesMap properties={mapItems} center={mapCenter} zoom={mapCenter ? 11 : 9} height={460} onBoundsChange={setBounds} />
              </div>
              <div className="grid grid--compact">{cards(mapItems)}</div>
            </>
          )}

          {mode === 'cerca' && (
            <>
              <div className="radius-bar">
                <label htmlFor="radio">Radio de búsqueda</label>
                <input
                  id="radio"
                  type="range"
                  min={1}
                  max={50}
                  value={nearby?.km ?? 10}
                  onChange={(e) => setNearby((n) => ({ center: n?.center ?? DEFAULT_POINT, km: Number(e.target.value) }))}
                />
                <strong>{nearby?.km ?? 10} km</strong>
              </div>
              {notice && <div className="alert alert--info">{notice}</div>}
              <div className="map-frame">
                {nearby ? (
                  <PropertiesMap
                    properties={nearbyItems}
                    center={nearby.center}
                    zoom={11}
                    height={420}
                    radius={{ center: nearby.center, km: nearby.km }}
                    onMapClick={(center) => setNearby((n) => ({ center, km: n?.km ?? 10 }))}
                  />
                ) : (
                  <div className="map-loading">Obteniendo tu ubicación…</div>
                )}
              </div>
              <p className="results__info">
                {nearbyItems.length} propiedades dentro de {nearby?.km ?? 10} km. Haz clic en el mapa para cambiar el punto de búsqueda.
              </p>
              <div className="grid grid--compact">{cards(nearbyItems)}</div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
