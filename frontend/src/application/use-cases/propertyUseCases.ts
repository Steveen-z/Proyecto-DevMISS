import type {
  CreatePropertyInput,
  MapBounds,
  NearbyQuery,
  PropertyFilters,
  PriceChangeResult,
  Property,
  PropertyEditDraft,
  PropertyPhoto,
  PropertyStatus,
} from '@/domain/entities/Property';
import { MAX_FOTOS } from '@/domain/entities/Property';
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

/** Resultado de guardar la edición; si algo falla a mitad, `done` dice qué sí se guardó. */
export class PartialSaveError extends Error {
  constructor(
    public readonly done: string[],
    cause: unknown,
  ) {
    const motivo = cause instanceof Error ? cause.message : 'Error inesperado';
    super(done.length ? `Se guardó: ${done.join(', ')}. Pero no se pudo completar el resto: ${motivo}` : motivo);
    this.name = 'PartialSaveError';
  }
}

export interface SaveEditResult {
  priceChange: PriceChangeResult | null;
}

/**
 * VENDEDOR: guarda de una vez lo editable tras publicar (título, descripción, precio y fotos).
 * La ubicación y los datos técnicos no forman parte del borrador: no se pueden cambiar.
 */
export class EditMyProperty {
  constructor(private readonly repo: PropertyRepository) {}

  /** Valida el borrador completo antes de tocar nada (para no guardar a medias por un error de forma). */
  validate(current: Property, d: PropertyEditDraft): void {
    const errors: Record<string, string> = {};
    const titulo = d.titulo.trim();
    const descripcion = d.descripcion.trim();
    if (titulo.length < 5 || titulo.length > 180) errors.titulo = 'El título debe tener entre 5 y 180 caracteres.';
    if (descripcion.length < 10 || descripcion.length > 10000) errors.descripcion = 'La descripción debe tener al menos 10 caracteres.';
    if (!Number.isFinite(d.precio) || d.precio <= 0) errors.precio = 'Ingresa un precio mayor que cero.';
    const existentes = (current.fotos ?? []).filter((f) => !d.removedPhotoIds.includes(f.id)).length;
    const total = existentes + d.newPhotos.length;
    if (total < 1) errors.fotos = 'La publicación debe conservar al menos una fotografía.';
    if (total > MAX_FOTOS) errors.fotos = `Solo se permiten hasta ${MAX_FOTOS} fotografías.`;
    if (Object.keys(errors).length) throw new ValidationError(errors);
  }

  hasChanges(current: Property, d: PropertyEditDraft): boolean {
    const portadaActual = current.fotos?.find((f) => f.portada)?.id;
    return (
      d.titulo.trim() !== current.titulo ||
      d.descripcion.trim() !== current.descripcion ||
      d.precio !== current.precio ||
      d.removedPhotoIds.length > 0 ||
      d.newPhotos.length > 0 ||
      (d.cover !== null && !(d.cover.kind === 'existing' && d.cover.id === portadaActual))
    );
  }

  /**
   * Orden: datos -> precio -> fotos nuevas -> portada -> quitar fotos. Quitar al final
   * garantiza que nunca se quede sin fotos aunque se reemplacen todas.
   */
  async save(current: Property, d: PropertyEditDraft): Promise<SaveEditResult> {
    this.validate(current, d);
    const done: string[] = [];
    let priceChange: PriceChangeResult | null = null;
    try {
      const titulo = d.titulo.trim();
      const descripcion = d.descripcion.trim();
      if (titulo !== current.titulo || descripcion !== current.descripcion) {
        await this.repo.updateInfo(current.id, {
          ...(titulo !== current.titulo ? { titulo } : {}),
          ...(descripcion !== current.descripcion ? { descripcion } : {}),
        });
        done.push('título y descripción');
      }
      if (d.precio !== current.precio) {
        priceChange = await this.repo.updatePrice(current.id, d.precio);
        done.push('precio');
      }

      let nuevas: PropertyPhoto[] = [];
      if (d.newPhotos.length) {
        const antes = new Set((current.fotos ?? []).map((f) => f.id));
        nuevas = (await this.repo.addPhotos(current.id, d.newPhotos)).filter((f) => !antes.has(f.id));
        done.push('fotos nuevas');
      }

      const portadaActual = current.fotos?.find((f) => f.portada)?.id;
      const portada = d.cover?.kind === 'new' ? nuevas[d.cover.index]?.id : d.cover?.kind === 'existing' ? d.cover.id : undefined;
      if (portada && portada !== portadaActual && !d.removedPhotoIds.includes(portada)) {
        await this.repo.setCoverPhoto(current.id, portada);
        done.push('portada');
      }

      for (const photoId of d.removedPhotoIds) await this.repo.removePhoto(current.id, photoId);
      if (d.removedPhotoIds.length) done.push('fotos eliminadas');
    } catch (e) {
      throw new PartialSaveError(done, e);
    }
    return { priceChange };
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
