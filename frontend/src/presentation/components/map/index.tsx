'use client';

import dynamic from 'next/dynamic';
import type { LocationPickerProps, PropertiesMapProps } from './LeafletMaps';

const MapLoading = () => <div className="map-loading">Cargando mapa…</div>;

/** Leaflet usa `window`, por eso se carga sólo en el cliente. */
export const PropertiesMap = dynamic<PropertiesMapProps>(
  () => import('./LeafletMaps').then((m) => m.PropertiesMap),
  { ssr: false, loading: MapLoading },
);

export const LocationPicker = dynamic<LocationPickerProps>(
  () => import('./LeafletMaps').then((m) => m.LocationPicker),
  { ssr: false, loading: MapLoading },
);
