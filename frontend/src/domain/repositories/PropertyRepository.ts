import type { Comparison } from '../entities/Comparison';
import type {
  CreatePropertyInput,
  MapBounds,
  NearbyQuery,
  Paginated,
  PriceChangeResult,
  Property,
  PropertyFilters,
  PropertyInfoChanges,
  PropertyPhoto,
  PropertyStatus,
} from '../entities/Property';

/**
 * Puerto (abstracción) que define el núcleo.
 * La infraestructura (HTTP al backend NestJS o datos mock) lo implementa.
 */
export interface PropertyRepository {
  /** Catálogo público: sólo publicaciones aprobadas. */
  findAll(filters: PropertyFilters): Promise<Paginated<Property>>;
  findById(id: string): Promise<Property | null>;
  /** Enlace wa.me para escribir al vendedor (requiere sesión; el número no viaja en el detalle). */
  whatsappLink(id: string): Promise<string>;
  findNearby(query: NearbyQuery): Promise<Property[]>;
  /** P12: compara de 2 a 4 propiedades lado a lado (requiere sesión). */
  compare(ids: string[]): Promise<Comparison>;
  findInBounds(bounds: MapBounds, filters?: PropertyFilters): Promise<Property[]>;
  /** VENDEDOR: sus publicaciones en cualquier estado de moderación. */
  findMine(): Promise<Property[]>;
  /** VENDEDOR: publicar (queda PENDIENTE hasta que el ADMIN la apruebe). */
  create(input: CreatePropertyInput): Promise<Property>;
  /** VENDEDOR: cambia solo título y descripción. */
  updateInfo(id: string, changes: PropertyInfoChanges): Promise<void>;
  /** VENDEDOR: cambia el precio (queda en el historial y avisa de las bajas a quien la guardó). */
  updatePrice(id: string, precio: number): Promise<PriceChangeResult>;
  /** Devuelve todas las fotos de la publicación tras agregarlas (en orden). */
  addPhotos(id: string, files: File[]): Promise<PropertyPhoto[]>;
  /** La publicación siempre conserva al menos una foto. */
  removePhoto(id: string, photoId: string): Promise<void>;
  setCoverPhoto(id: string, photoId: string): Promise<void>;
  /** VENDEDOR: marcar como disponible / reservada / vendida. */
  setAvailability(id: string, estado: PropertyStatus): Promise<Property>;
}
