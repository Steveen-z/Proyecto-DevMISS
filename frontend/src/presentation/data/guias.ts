/** Guías prácticas para compradores y vendedores (contenido estático). */
export interface Guia {
  slug: string;
  titulo: string;
  resumen: string;
  imagen: string;
  minutos: number;
  secciones: { titulo: string; parrafos: string[] }[];
}

export const GUIAS: Guia[] = [
  {
    slug: 'comprar-un-terreno',
    titulo: 'Qué revisar antes de comprar un terreno',
    resumen: 'Documentos, servicios y visitas: lo básico para comprar un lote o terreno con tranquilidad.',
    imagen: '/images/propiedades/terreno-1.jpg',
    minutos: 4,
    secciones: [
      {
        titulo: 'Confirma quién es el dueño',
        parrafos: [
          'Pide al vendedor una copia de la escritura y verifica en el Centro Nacional de Registros (CNR) que el inmueble esté a su nombre y que no tenga hipotecas ni embargos inscritos.',
          'Si el terreno es parte de un inmueble más grande, pregunta si ya está desmembrado (separado legalmente) o si el trámite está pendiente.',
        ],
      },
      {
        titulo: 'Revisa los servicios y el acceso',
        parrafos: [
          'Pregunta si hay agua potable, energía eléctrica y aguas negras disponibles en el lugar, y cuánto costaría conectarse si aún no llegan.',
          'Visita el terreno en época lluviosa si puedes: así verás si el acceso se complica o si el agua se estanca.',
        ],
      },
      {
        titulo: 'Usa el mapa a tu favor',
        parrafos: [
          'En InmobiSV cada publicación tiene su ubicación exacta. Usa la vista "Cerca de mí" para comparar terrenos dentro del radio que te interesa.',
        ],
      },
    ],
  },
  {
    slug: 'vender-mas-rapido',
    titulo: 'Cómo publicar tu propiedad para venderla más rápido',
    resumen: 'Fotos, precio y descripción: los detalles que hacen que los compradores te escriban.',
    imagen: '/images/propiedades/casa-1.jpg',
    minutos: 3,
    secciones: [
      {
        titulo: 'Fotos con buena luz',
        parrafos: [
          'Toma las fotos de día, con las ventanas abiertas y los espacios ordenados. La primera foto es la que aparece en el catálogo: elige la fachada o el espacio más atractivo.',
        ],
      },
      {
        titulo: 'Un precio realista',
        parrafos: [
          'Compara con propiedades parecidas en la misma zona usando los filtros de ubicación, tipo y precio. Un precio fuera de rango hace que tu publicación se pierda entre las demás.',
        ],
      },
      {
        titulo: 'Documentos listos',
        parrafos: [
          'Adjunta la escritura o una solvencia al publicar: el equipo de InmobiSV la revisa y tu publicación se aprueba más rápido.',
          'Responde las consultas desde tu panel de vendedor; los compradores valoran una respuesta el mismo día.',
        ],
      },
    ],
  },
  {
    slug: 'primera-vivienda',
    titulo: 'Tu primera vivienda: pasos para comprar casa',
    resumen: 'Desde definir tu presupuesto hasta la firma: una ruta sencilla para quien compra por primera vez.',
    imagen: '/images/propiedades/sala-1.jpg',
    minutos: 5,
    secciones: [
      {
        titulo: 'Define cuánto puedes pagar',
        parrafos: [
          'Si vas a financiar, consulta con tu banco o con el Fondo Social para la Vivienda cuánto te prestarían antes de buscar. Así filtras desde el inicio por precio máximo.',
        ],
      },
      {
        titulo: 'Guarda y compara',
        parrafos: [
          'Marca con el corazón las propiedades que te gusten: quedan en "Propiedades guardadas" para compararlas con calma.',
        ],
      },
      {
        titulo: 'Pregunta todo antes de visitar',
        parrafos: [
          'Usa el botón "Contactar" para preguntar por el estado de la escritura, los servicios y los gastos de mantenimiento. Las respuestas te llegan a "Consultas y mensajes".',
        ],
      },
    ],
  },
];

export const findGuia = (slug: string) => GUIAS.find((g) => g.slug === slug);
