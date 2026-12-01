import type {
  CreatePropertyInput,
  MapBounds,
  NearbyQuery,
  PropertyFilters,
  PropertyInfoChanges,
  PropertyStatus,
} from '@/domain/entities/Property';
import type { PropertyRepository } from '@/domain/repositories/PropertyRepository';

export class ValidationError extends Error {
  constructor(public readonly fields: Record<string, string>) {
    super(Object.values(fields)[0] ?? 'Datos inválidos');
    this.name = 'ValidationError';
  }
}

export class SearchProperties {
  constructor(private readonly repo: PropertyRepository) {}

  execute(filters: PropertyFilters) {
    const clean: PropertyFilters = { page: 1, limit: 9, ...filters };
    if (
      clean.precioMin !== undefined &&
      clean.precioMax !== undefined &&
      clean.precioMin > clean.precioMax
    ) {
      [clean.precioMin, clean.precioMax] = [clean.precioMax, clean.precioMin];
    }
    return this.repo.findAll(clean);
  }
}

export class GetPropertyDetail {
  constructor(private readonly repo: PropertyRepository) {}
  execute(id: string) {
    return this.repo.findById(id);
  }
}

/** Enlace wa.me del vendedor; la web solo conecta y la conversación sigue en WhatsApp. */
export class GetWhatsAppLink {
  constructor(private readonly repo: PropertyRepository) {}
  execute(id: string) {
    return this.repo.whatsappLink(id);
  }
}

/** P12: compara de 2 a 4 propiedades guardadas (mismo tipo y misma operación). */
export class CompareProperties {
  constructor(private readonly repo: PropertyRepository) {}
  execute(ids: string[]) {
    return this.repo.compare(ids);
  }
}

/** VENDEDOR: edición limitada tras publicar (título, descripción, precio y fotos). */
export class EditMyProperty {
  constructor(private readonly repo: PropertyRepository) {}

  updateInfo(id: string, changes: PropertyInfoChanges) {
    const errors: Record<string, string> = {};
    const titulo = changes.titulo?.trim();
    const descripcion = changes.descripcion?.trim();
    if (titulo !== undefined && (titulo.length < 5 || titulo.length > 180)) {
      errors.titulo = 'El título debe tener entre 5 y 180 caracteres.';
    }
    if (descripcion !== undefined && (descripcion.length < 10 || descripcion.length > 10000)) {
      errors.descripcion = 'La descripción debe tener al menos 10 caracteres.';
    }
    if (Object.keys(errors).length) throw new ValidationError(errors);
    return this.repo.updateInfo(id, { titulo, descripcion });
  }

  updatePrice(id: string, precio: number) {
    if (!Number.isFinite(precio) || precio <= 0) throw new ValidationError({ precio: 'Ingresa un precio mayor que cero.' });
    return this.repo.updatePrice(id, precio);
  }

  addPhotos(id: string, files: File[]) {
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (!images.length) throw new ValidationError({ fotos: 'Elige al menos una imagen.' });
    return this.repo.addPhotos(id, images);
  }

  removePhoto(id: string, photoId: string) {
    return this.repo.removePhoto(id, photoId);
  }

  setCoverPhoto(id: string, photoId: string) {
    return this.repo.setCoverPhoto(id, photoId);
  }
}

export class FindNearbyProperties {
  constructor(private readonly repo: PropertyRepository) {}
  execute(query: NearbyQuery) {
    const radioKm = Math.min(Math.max(query.radioKm, 0.5), 100);
    return this.repo.findNearby({ ...query, radioKm });
  }
}

export class FindPropertiesInMapArea {
  constructor(private readonly repo: PropertyRepository) {}
  execute(bounds: MapBounds, filters?: PropertyFilters) {
    return this.repo.findInBounds(bounds, filters);
  }
}

export class GetMyProperties {
  constructor(private readonly repo: PropertyRepository) {}
  execute() {
    return this.repo.findMine();
  }
}

export class ChangeAvailability {
  constructor(private readonly repo: PropertyRepository) {}
  execute(id: string, estado: PropertyStatus) {
    return this.repo.setAvailability(id, estado);
  }
}

export class PublishProperty {
  constructor(private readonly repo: PropertyRepository) {}

  execute(input: CreatePropertyInput) {
    const errors: Record<string, string> = {};
    if (input.titulo.trim().length < 5) errors.titulo = 'El título debe tener al menos 5 caracteres.';
    if (!input.tipo) errors.tipo = 'Selecciona el tipo de propiedad.';
    if (!(input.precio > 0)) errors.precio = 'Ingresa un precio mayor a $0.';
    if (!input.ubicacion.departamento) errors.departamento = 'Selecciona el departamento.';
    if (!input.ubicacion.municipio.trim()) errors.ubicacion = 'Ingresa el municipio o colonia.';
    if (!input.operacion) errors.operacion = 'Indica si es venta o renta.';
    if (input.descripcion.trim().length < 10) errors.descripcion = 'Describe la propiedad (mínimo 10 caracteres).';
    if (!input.areaM2 || input.areaM2 <= 0) errors.areaM2 = 'Indica el área del terreno en m².';
    if (input.tipo === 'CASA') {
      if (!input.habitaciones || input.habitaciones < 1)
        errors.habitaciones = 'Indica cuántas habitaciones tiene.';
      if (!input.banos || input.banos < 1) errors.banos = 'Indica cuántos baños tiene.';
      if (!input.areaConstruidaM2 || input.areaConstruidaM2 <= 0)
        errors.areaConstruidaM2 = 'Indica el área construida en m².';
    }
    if (input.imagenes.length < 1) errors.imagenes = 'Sube al menos una fotografía.';
    if (input.imagenes.length > 10) errors.imagenes = 'Puedes subir un máximo de 10 fotografías.';
    if (input.documento && input.documento.size > 10 * 1024 * 1024)
      errors.documento = 'El documento no debe pesar más de 10 MB.';
    if (Object.keys(errors).length > 0) throw new ValidationError(errors);
    return this.repo.create(input);
  }
}
