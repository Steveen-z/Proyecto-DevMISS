/** Tipos de aviso que genera el backend para quien guardó una propiedad. */
export type NotificationKind = 'BAJA_PRECIO' | 'SUBIDA_PRECIO' | 'CAMBIO_ESTADO' | 'OTRO';

export interface AppNotification {
  id: string;
  tipo: NotificationKind;
  titulo: string;
  mensaje: string;
  /** Propiedad a la que se refiere el aviso (si sigue existiendo). */
  propiedadId?: string;
  creadaEn: string;
  leida: boolean;
}

export interface NotificationPage {
  items: AppNotification[];
  total: number;
  noLeidas: number;
}
