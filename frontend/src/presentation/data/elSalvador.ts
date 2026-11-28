import type { GeoPoint } from '@/domain/entities/Property';

/** Departamentos de El Salvador con su punto central aproximado (para centrar el mapa). */
export const DEPARTAMENTOS: { nombre: string; centro: GeoPoint }[] = [
  { nombre: 'Ahuachapán', centro: { lat: 13.9214, lng: -89.845 } },
  { nombre: 'Cabañas', centro: { lat: 13.8644, lng: -88.7494 } },
  { nombre: 'Chalatenango', centro: { lat: 14.0333, lng: -88.9333 } },
  { nombre: 'Cuscatlán', centro: { lat: 13.7167, lng: -88.9333 } },
  { nombre: 'La Libertad', centro: { lat: 13.6769, lng: -89.2797 } },
  { nombre: 'La Paz', centro: { lat: 13.5, lng: -88.9833 } },
  { nombre: 'La Unión', centro: { lat: 13.3369, lng: -87.8439 } },
  { nombre: 'Morazán', centro: { lat: 13.7667, lng: -88.1 } },
  { nombre: 'San Miguel', centro: { lat: 13.4833, lng: -88.1833 } },
  { nombre: 'San Salvador', centro: { lat: 13.6929, lng: -89.2182 } },
  { nombre: 'San Vicente', centro: { lat: 13.6333, lng: -88.8 } },
  { nombre: 'Santa Ana', centro: { lat: 13.9942, lng: -89.5597 } },
  { nombre: 'Sonsonate', centro: { lat: 13.7189, lng: -89.7242 } },
  { nombre: 'Usulután', centro: { lat: 13.35, lng: -88.45 } },
];

export function centroDepartamento(nombre?: string): GeoPoint | undefined {
  return DEPARTAMENTOS.find((d) => d.nombre === nombre)?.centro;
}
