'use client';

/**
 * Implementación concreta de mapas con Leaflet + OpenStreetMap.
 * Sólo se carga en el navegador (ver ./index.tsx). Si mañana se cambia a Google Maps
 * o Mapbox, sólo se reemplaza este archivo: las páginas no cambian.
 */
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import Link from 'next/link';
import { useEffect } from 'react';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type { GeoPoint, MapBounds, Property } from '@/domain/entities/Property';
import { EL_SALVADOR_CENTER } from '@/domain/services/geo';
import { formatPrice } from '@/presentation/utils/format';

const pinIcon = (active = false) =>
  L.divIcon({
    className: active ? 'map-pin map-pin--active' : 'map-pin',
    html: '<span></span>',
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
  });

const userIcon = L.divIcon({
  className: 'map-pin map-pin--user',
  html: '<span></span>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

function Recenter({ center, zoom }: { center: GeoPoint; zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], zoom ?? map.getZoom());
  }, [center.lat, center.lng, zoom, map]);
  return null;
}

function BoundsWatcher({ onChange }: { onChange: (b: MapBounds) => void }) {
  const map = useMapEvents({
    moveend: () => emit(),
  });
  const emit = () => {
    const b = map.getBounds();
    onChange({ north: b.getNorth(), south: b.getSouth(), east: b.getEast(), west: b.getWest() });
  };
  useEffect(() => {
    emit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function ClickHandler({ onClick }: { onClick: (p: GeoPoint) => void }) {
  useMapEvents({ click: (e) => onClick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

/* ---------- Mapa con varias propiedades ---------- */

export interface PropertiesMapProps {
  properties: Property[];
  center?: GeoPoint;
  zoom?: number;
  height?: number | string;
  highlightId?: string;
  showPopups?: boolean;
  radius?: { center: GeoPoint; km: number } | null;
  onBoundsChange?: (b: MapBounds) => void;
  onMapClick?: (p: GeoPoint) => void;
}

export function PropertiesMap({
  properties,
  center = EL_SALVADOR_CENTER,
  zoom = 9,
  height = 420,
  highlightId,
  showPopups = true,
  radius,
  onBoundsChange,
  onMapClick,
}: PropertiesMapProps) {
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={zoom}
      scrollWheelZoom
      style={{ height, width: '100%' }}
      className="leaflet-box"
    >
      <TileLayer url={TILE_URL} attribution={TILE_ATTR} />
      <Recenter center={center} zoom={zoom} />
      {onBoundsChange && <BoundsWatcher onChange={onBoundsChange} />}
      {onMapClick && <ClickHandler onClick={onMapClick} />}

      {radius && (
        <>
          <Circle
            center={[radius.center.lat, radius.center.lng]}
            radius={radius.km * 1000}
            pathOptions={{ color: '#3d1a78', fillColor: '#1fb5b5', fillOpacity: 0.12, weight: 2 }}
          />
          <Marker position={[radius.center.lat, radius.center.lng]} icon={userIcon} />
        </>
      )}

      {properties.map((p) => (
        <Marker
          key={p.id}
          position={[p.ubicacion.lat, p.ubicacion.lng]}
          icon={pinIcon(p.id === highlightId)}
        >
          {showPopups && (
            <Popup>
              <div className="map-popup">
                <strong>{p.titulo}</strong>
                <span>
                  {p.ubicacion.municipio}, {p.ubicacion.departamento}
                </span>
                <span className="map-popup__price">{formatPrice(p.precio)}</span>
                <Link href={`/propiedades/${p.id}`}>Ver detalle →</Link>
              </div>
            </Popup>
          )}
        </Marker>
      ))}
    </MapContainer>
  );
}

/* ---------- Selector de ubicación (publicar propiedad) ---------- */

export interface LocationPickerProps {
  value: GeoPoint | null;
  center: GeoPoint;
  zoom?: number;
  height?: number | string;
  onChange: (p: GeoPoint) => void;
}

export function LocationPicker({ value, center, zoom = 13, height = 280, onChange }: LocationPickerProps) {
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={zoom}
      scrollWheelZoom
      style={{ height, width: '100%' }}
      className="leaflet-box"
    >
      <TileLayer url={TILE_URL} attribution={TILE_ATTR} />
      <Recenter center={center} zoom={zoom} />
      <ClickHandler onClick={onChange} />
      {value && (
        <Marker
          position={[value.lat, value.lng]}
          icon={pinIcon(true)}
          draggable
          eventHandlers={{
            dragend: (e) => {
              const ll = (e.target as L.Marker).getLatLng();
              onChange({ lat: ll.lat, lng: ll.lng });
            },
          }}
        />
      )}
    </MapContainer>
  );
}
