import type {
  CreatePropertyInput,
  MapBounds,
  NearbyQuery,
  Paginated,
  Property,
  PropertyFilters,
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
  findNearby(query: NearbyQuery): Promise<Property[]>;
  findInBounds(bounds: MapBounds, filters?: PropertyFilters): Promise<Property[]>;
  /** VENDEDOR: sus publicaciones en cualquier estado de moderación. */
  findMine(): Promise<Property[]>;
  /** VENDEDOR: publicar (queda PENDIENTE hasta que el ADMIN la apruebe). */
  create(input: CreatePropertyInput): Promise<Property>;
  /** VENDEDOR: marcar como disponible / reservada / vendida. */
  setAvailability(id: string, estado: PropertyStatus): Promise<Property>;
}
