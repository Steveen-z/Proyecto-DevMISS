'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { PropertiesMap } from '@/presentation/components/map';
import { useProperty } from '@/presentation/hooks/useProperty';
import { googleMapsUrl } from '@/presentation/utils/format';

export default function PropertyLocationPage() {
  const { id } = useParams<{ id: string }>();
  const { property: p, loading, error } = useProperty(id);

  if (loading) return <div className="page-loading">Cargando ubicación…</div>;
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

  const u = p.ubicacion;
  const linea1 = u.colonia ?? u.direccion ?? u.municipio;
  const linea2 = [u.municipio, u.departamento, 'El Salvador'].filter(Boolean).join(', ');

  return (
    <div className="container section">
      <h1 className="page-title">Ubicación de la propiedad</h1>
      <p className="muted small">
        {linea1}, {u.departamento}, El Salvador
      </p>

      <div className="location">
        <div className="map-frame map-frame--rounded">
          <PropertiesMap
            properties={[p]}
            center={{ lat: u.lat, lng: u.lng }}
            zoom={15}
            height={420}
            highlightId={p.id}
            showPopups={false}
          />
        </div>

        <aside className="location__side">
          <h2 className="box-title">Dirección</h2>
          <p>{u.direccion ?? linea1}</p>
          <p className="muted">{linea2}</p>

          <h2 className="box-title">Referencia</h2>
          <p>{u.referencia ?? 'Sin referencia registrada.'}</p>

          <div className="location__actions">
            <a className="btn btn--teal" href={googleMapsUrl(u.lat, u.lng)} target="_blank" rel="noopener noreferrer">
              Abrir en Google Maps
            </a>
            <Link className="btn btn--purple" href={`/propiedades/${p.id}`}>
              Volver al detalle
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
