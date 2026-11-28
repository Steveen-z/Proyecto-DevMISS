import type {
  CreatePropertyInput,
  MapBounds,
  NearbyQuery,
  Paginated,
  Property,
  PropertyFilters,
  PropertyStatus,
} from '@/domain/entities/Property';
import type { PropertyRepository } from '@/domain/repositories/PropertyRepository';
import { ApiError, apiRequest } from '../http/apiClient';
import { endpoints } from '../http/endpoints';
import { toPaginated, toProperty, toPropertyList } from '../http/mappers';

function filtersToQuery(f: PropertyFilters = {}) {
  return {
    q: f.texto,
    ubicacion: f.ubicacion,
    departamento: f.departamento,
    tipo: f.tipos?.length ? f.tipos.join(',') : f.tipo || undefined,
    precioMin: f.precioMin,
    precioMax: f.precioMax,
    habitaciones: f.habitaciones,
    page: f.page,
    limit: f.limit,
  };
}

export class HttpPropertyRepository implements PropertyRepository {
  async findAll(filters: PropertyFilters): Promise<Paginated<Property>> {
    const raw = await apiRequest(endpoints.properties.list, { query: filtersToQuery(filters) });
    return toPaginated(raw, filters.page ?? 1, filters.limit ?? 9);
  }

  async findById(id: string): Promise<Property | null> {
    try {
      return toProperty(await apiRequest(endpoints.properties.byId(id)));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  }

  async findNearby({ lat, lng, radioKm }: NearbyQuery): Promise<Property[]> {
    const raw = await apiRequest(endpoints.properties.nearby, {
      query: { lat, lng, radioKm, radio: radioKm * 1000 },
    });
    return toPropertyList(raw);
  }

  async findInBounds(b: MapBounds, filters?: PropertyFilters): Promise<Property[]> {
    const raw = await apiRequest(endpoints.properties.inBounds, {
      query: {
        ...filtersToQuery(filters),
        page: undefined,
        limit: undefined,
        norte: b.north,
        sur: b.south,
        este: b.east,
        oeste: b.west,
        north: b.north,
        south: b.south,
        east: b.east,
        west: b.west,
      },
    });
    return toPropertyList(raw);
  }

  async findMine(): Promise<Property[]> {
    return toPropertyList(await apiRequest(endpoints.properties.mine));
  }

  async create(input: CreatePropertyInput): Promise<Property> {
    const form = new FormData();
    form.append('titulo', input.titulo);
    form.append('descripcion', input.descripcion);
    form.append('tipo', input.tipo);
    form.append('precio', String(input.precio));
    if (input.habitaciones !== undefined) form.append('habitaciones', String(input.habitaciones));
    if (input.banos !== undefined) form.append('banos', String(input.banos));
    if (input.areaM2 !== undefined) form.append('areaM2', String(input.areaM2));
    form.append('departamento', input.ubicacion.departamento);
    form.append('municipio', input.ubicacion.municipio);
    if (input.ubicacion.colonia) form.append('colonia', input.ubicacion.colonia);
    if (input.ubicacion.direccion) form.append('direccion', input.ubicacion.direccion);
    if (input.ubicacion.referencia) form.append('referencia', input.ubicacion.referencia);
    form.append('lat', String(input.ubicacion.lat));
    form.append('lng', String(input.ubicacion.lng));
    input.imagenes.forEach((file) => form.append('imagenes', file));
    if (input.documento) form.append('documento', input.documento);

    return toProperty(await apiRequest(endpoints.properties.create, { method: 'POST', body: form }));
  }

  async setAvailability(id: string, estado: PropertyStatus): Promise<Property> {
    const raw = await apiRequest(endpoints.properties.availability(id), {
      method: 'PATCH',
      body: { estado },
    });
    return toProperty(raw);
  }
}
