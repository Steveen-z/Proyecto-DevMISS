import type { Property } from '@/domain/entities/Property';
import type { User } from '@/domain/entities/User';
import type { AuditEntry, Inquiry, LegalDocument, RoleChangeRequest } from '@/domain/entities/Workflow';

/**
 * Datos de prueba usados cuando el frontend corre sin backend (modo mock).
 * Hay un usuario por rol para probar cada vista.
 */

export interface StoredUser extends User {
  password: string;
}

export const DEMO_PASSWORD = 'demo12345';

export const MOCK_USERS: StoredUser[] = [
  { id: 'u-cli', nombreCompleto: 'Mario Bonilla', email: 'cliente@inmobisv.com', telefono: '7000-0000', rol: 'CLIENTE', estado: 'ACTIVO', password: DEMO_PASSWORD, creadoEn: '2026-09-02T10:00:00Z' },
  { id: 'u-vend', nombreCompleto: 'Brenda Martínez', email: 'vendedor@inmobisv.com', telefono: '7111-2233', whatsappVerificado: true, rol: 'VENDEDOR', estado: 'ACTIVO', password: DEMO_PASSWORD, creadoEn: '2026-08-15T10:00:00Z' },
  { id: 'u-adm', nombreCompleto: 'Administrador InmobiSV', email: 'admin@inmobisv.com', telefono: '2600-0000', rol: 'ADMIN', estado: 'ACTIVO', password: DEMO_PASSWORD, creadoEn: '2026-08-01T10:00:00Z' },
  { id: 'u-ana', nombreCompleto: 'Ana López', email: 'ana.lopez@correo.com', telefono: '7444-5566', rol: 'CLIENTE', estado: 'ACTIVO', password: DEMO_PASSWORD, creadoEn: '2026-10-20T10:00:00Z' },
  { id: 'u-jose', nombreCompleto: 'José Ramírez', email: 'jose.ramirez@correo.com', telefono: '7888-9900', whatsappVerificado: true, rol: 'VENDEDOR', estado: 'ACTIVO', password: DEMO_PASSWORD, creadoEn: '2026-09-11T10:00:00Z' },
  { id: 'u-luis', nombreCompleto: 'Luis Hernández', email: 'luis.h@correo.com', telefono: '7222-1100', rol: 'CLIENTE', estado: 'SUSPENDIDO', password: DEMO_PASSWORD, creadoEn: '2026-10-02T10:00:00Z' },
];

const IMG = (n: string) => `/images/propiedades/${n}.jpg`;

export const MOCK_PROPERTIES: Property[] = [
  {
    id: '1', codigo: 'MB-001', titulo: 'Casa en Colonia Molino',
    descripcion: 'Casa cómoda en zona residencial, con patio y espacios iluminados. Ideal para familias. Consulta disponibilidad y agenda una visita.',
    tipo: 'CASA', estado: 'DISPONIBLE', moderacion: 'APROBADA', precio: 45000, habitaciones: 3, banos: 2, areaM2: 180,
    imagenes: [IMG('casa-1'), IMG('sala-1'), IMG('dormitorio-1'), IMG('sala-2'), IMG('dormitorio-2')],
    ubicacion: { lat: 13.4869, lng: -88.1702, departamento: 'San Miguel', municipio: 'San Miguel Centro', colonia: 'Colonia Molino', direccion: 'Col. Molino, Pje. Abeleda, Casa 42', referencia: 'Zona residencial cercana a comercios y vías principales.' },
    vendedorId: 'u-vend', vendedorNombre: 'Brenda Martínez', creadoEn: '2026-10-01T10:00:00Z',
  },
  {
    id: '2', codigo: 'MB-002', titulo: 'Casa en Ciudad Jardín',
    descripcion: 'Casa moderna de dos niveles con cochera para dos vehículos, cocina amplia y área de lavandería.',
    tipo: 'CASA', estado: 'DISPONIBLE', moderacion: 'APROBADA', precio: 62000, habitaciones: 4, banos: 3, areaM2: 220,
    imagenes: [IMG('casa-2'), IMG('sala-2'), IMG('dormitorio-2'), IMG('sala-1')],
    ubicacion: { lat: 13.4731, lng: -88.1648, departamento: 'San Miguel', municipio: 'San Miguel Centro', colonia: 'Ciudad Jardín', direccion: 'Ciudad Jardín, Av. Los Almendros #15', referencia: 'A dos cuadras del centro comercial Metrocentro San Miguel.' },
    vendedorId: 'u-vend', vendedorNombre: 'Brenda Martínez', creadoEn: '2026-10-05T10:00:00Z',
  },
  {
    id: '3', codigo: 'MB-003', titulo: 'Apartamento en San Benito',
    descripcion: 'Apartamento moderno con seguridad 24/7, piscina y parqueo techado.',
    tipo: 'CASA', estado: 'DISPONIBLE', moderacion: 'APROBADA', precio: 128000, habitaciones: 2, banos: 2, areaM2: 95,
    imagenes: [IMG('apartamento-1'), IMG('sala-1'), IMG('dormitorio-1'), IMG('apartamento-2')],
    ubicacion: { lat: 13.7008, lng: -89.2369, departamento: 'San Salvador', municipio: 'San Salvador Centro', colonia: 'Colonia San Benito', direccion: 'Calle La Reforma, Torre Vista, Apto. 5B', referencia: 'Frente a la zona rosa, cerca de restaurantes y hoteles.' },
    vendedorId: 'u-jose', vendedorNombre: 'José Ramírez', creadoEn: '2026-10-08T10:00:00Z',
  },
  {
    id: '4', codigo: 'MB-004', titulo: 'Terreno con vista al mar en El Tunco',
    descripcion: 'Terreno plano con acceso a servicios básicos, ideal para proyecto turístico.',
    tipo: 'TERRENO', estado: 'DISPONIBLE', moderacion: 'APROBADA', precio: 85000, areaM2: 1400,
    imagenes: [IMG('terreno-2')],
    ubicacion: { lat: 13.4945, lng: -89.3815, departamento: 'La Libertad', municipio: 'La Libertad Costa', colonia: 'Playa El Tunco', direccion: 'Carretera del Litoral km 42', referencia: 'A 5 minutos de la playa El Tunco.' },
    vendedorId: 'u-jose', vendedorNombre: 'José Ramírez', creadoEn: '2026-10-10T10:00:00Z',
  },
  {
    id: '5', codigo: 'MB-005', titulo: 'Lote en Santa Ana',
    descripcion: 'Lote urbanizado en residencial cerrada, con agua potable y energía eléctrica.',
    tipo: 'LOTE', estado: 'DISPONIBLE', moderacion: 'APROBADA', precio: 18500, areaM2: 300,
    imagenes: [IMG('lote-1')],
    ubicacion: { lat: 13.9946, lng: -89.5589, departamento: 'Santa Ana', municipio: 'Santa Ana Centro', colonia: 'Residencial El Palmar', referencia: 'Cerca del redondel de la Av. Independencia.' },
    vendedorId: 'u-vend', vendedorNombre: 'Brenda Martínez', creadoEn: '2026-10-12T10:00:00Z',
  },
  {
    id: '6', codigo: 'MB-006', titulo: 'Casa en Santa Tecla',
    descripcion: 'Casa remodelada con jardín, terraza y clima fresco todo el año.',
    tipo: 'CASA', estado: 'RESERVADA', moderacion: 'APROBADA', precio: 98000, habitaciones: 3, banos: 2, areaM2: 160,
    imagenes: [IMG('casa-3'), IMG('sala-2'), IMG('dormitorio-1')],
    ubicacion: { lat: 13.6769, lng: -89.2797, departamento: 'La Libertad', municipio: 'La Libertad Sur', colonia: 'Jardines de la Sabana', referencia: 'A 10 minutos del Paseo El Carmen.' },
    vendedorId: 'u-jose', vendedorNombre: 'José Ramírez', creadoEn: '2026-10-15T10:00:00Z',
  },
  {
    id: '7', codigo: 'MB-007', titulo: 'Terreno agrícola en Usulután',
    descripcion: 'Terreno con nacimiento de agua, apto para cultivo o crianza de ganado.',
    tipo: 'TERRENO', estado: 'DISPONIBLE', moderacion: 'APROBADA', precio: 35000, areaM2: 7000,
    imagenes: [IMG('terreno-3')],
    ubicacion: { lat: 13.3487, lng: -88.441, departamento: 'Usulután', municipio: 'Usulután Este', referencia: 'Acceso por calle de tierra en buen estado.' },
    vendedorId: 'u-vend', vendedorNombre: 'Brenda Martínez', creadoEn: '2026-10-18T10:00:00Z',
  },
  {
    id: '8', codigo: 'MB-008', titulo: 'Casa en Antiguo Cuscatlán',
    descripcion: 'Casa amplia en colonia privada, con estudio, cuarto de servicio y jardín.',
    tipo: 'CASA', estado: 'DISPONIBLE', moderacion: 'APROBADA', precio: 175000, habitaciones: 4, banos: 4, areaM2: 320,
    imagenes: [IMG('casa-2'), IMG('dormitorio-2'), IMG('sala-1')],
    ubicacion: { lat: 13.6652, lng: -89.2503, departamento: 'La Libertad', municipio: 'La Libertad Este', colonia: 'Antiguo Cuscatlán', referencia: 'Cerca de universidades y centros comerciales.' },
    vendedorId: 'u-jose', vendedorNombre: 'José Ramírez', creadoEn: '2026-10-20T10:00:00Z',
  },
  {
    id: '9', codigo: 'MB-009', titulo: 'Lote en Chalatenango',
    descripcion: 'Lote con clima fresco y vista a las montañas, a orillas de carretera.',
    tipo: 'LOTE', estado: 'DISPONIBLE', moderacion: 'APROBADA', precio: 12000, areaM2: 450,
    imagenes: [IMG('lote-1')],
    ubicacion: { lat: 14.0335, lng: -88.9346, departamento: 'Chalatenango', municipio: 'Chalatenango Centro', referencia: 'A 3 km del parque central.' },
    vendedorId: 'u-jose', vendedorNombre: 'José Ramírez', creadoEn: '2026-10-22T10:00:00Z',
  },
  {
    id: '10', codigo: 'MB-010', titulo: 'Casa en Colonia Hirleman',
    descripcion: 'Casa de una planta, lista para habitar, con patio trasero.',
    tipo: 'CASA', estado: 'DISPONIBLE', moderacion: 'APROBADA', precio: 39500, habitaciones: 2, banos: 1, areaM2: 120,
    imagenes: [IMG('casa-3'), IMG('sala-1'), IMG('dormitorio-2')],
    ubicacion: { lat: 13.4905, lng: -88.189, departamento: 'San Miguel', municipio: 'San Miguel Centro', colonia: 'Colonia Hirleman', referencia: 'Cerca de la Universidad de El Salvador, Facultad Multidisciplinaria Oriental.' },
    vendedorId: 'u-vend', vendedorNombre: 'Brenda Martínez', creadoEn: '2026-10-25T10:00:00Z',
  },
  {
    id: '11', codigo: 'MB-011', titulo: 'Apartamento en Colonia Escalón',
    descripcion: 'Apartamento de dos habitaciones con balcón y vista a la ciudad.',
    tipo: 'CASA', estado: 'DISPONIBLE', moderacion: 'PENDIENTE', precio: 89000, habitaciones: 2, banos: 2, areaM2: 88,
    imagenes: [IMG('apartamento-2'), IMG('sala-2')],
    ubicacion: { lat: 13.7037, lng: -89.2445, departamento: 'San Salvador', municipio: 'San Salvador Centro', colonia: 'Colonia Escalón', referencia: 'Cerca de Paseo General Escalón.' },
    vendedorId: 'u-vend', vendedorNombre: 'Brenda Martínez', creadoEn: '2026-11-25T10:00:00Z',
  },
  {
    id: '12', codigo: 'MB-012', titulo: 'Terreno en La Unión',
    descripcion: 'Terreno frente al golfo de Fonseca.',
    tipo: 'TERRENO', estado: 'DISPONIBLE', moderacion: 'RECHAZADA', motivoRechazo: 'Faltan fotografías reales del terreno y la escritura no es legible.', precio: 52000, areaM2: 2100,
    imagenes: [IMG('terreno-1')],
    ubicacion: { lat: 13.3369, lng: -87.8439, departamento: 'La Unión', municipio: 'La Unión Sur', referencia: 'Frente al golfo.' },
    vendedorId: 'u-vend', vendedorNombre: 'Brenda Martínez', creadoEn: '2026-11-20T10:00:00Z',
  },
  {
    id: '13', codigo: 'MB-013', titulo: 'Casa en Sonsonate',
    descripcion: 'Casa con amplio patio, ideal para negocio familiar.',
    tipo: 'CASA', estado: 'DISPONIBLE', moderacion: 'PENDIENTE', precio: 41000, habitaciones: 3, banos: 1, areaM2: 150,
    imagenes: [IMG('casa-1'), IMG('sala-2')],
    ubicacion: { lat: 13.7189, lng: -89.7242, departamento: 'Sonsonate', municipio: 'Sonsonate Centro', referencia: 'A cinco cuadras del parque central.' },
    vendedorId: 'u-jose', vendedorNombre: 'José Ramírez', creadoEn: '2026-11-26T10:00:00Z',
  },
];

export const MOCK_INQUIRIES: Inquiry[] = [
  { id: 'c1', propiedadId: '1', propiedadTitulo: 'Casa en Colonia Molino', clienteId: 'u-cli', clienteNombre: 'Mario Bonilla', clienteEmail: 'cliente@inmobisv.com', vendedorId: 'u-vend', mensaje: 'Buenas tardes, ¿la casa tiene escrituras al día? Me interesa visitarla este sábado.', respuesta: '¡Hola Mario! Sí, todo está en regla. El sábado a las 10:00 a. m. estaría bien.', estado: 'RESPONDIDA', creadoEn: '2026-11-20T15:30:00Z' },
  { id: 'c2', propiedadId: '2', propiedadTitulo: 'Casa en Ciudad Jardín', clienteId: 'u-cli', clienteNombre: 'Mario Bonilla', clienteEmail: 'cliente@inmobisv.com', vendedorId: 'u-vend', mensaje: '¿Aceptan financiamiento bancario? ¿El precio es negociable?', estado: 'PENDIENTE', creadoEn: '2026-11-26T09:10:00Z' },
  { id: 'c3', propiedadId: '5', propiedadTitulo: 'Lote en Santa Ana', clienteId: 'u-ana', clienteNombre: 'Ana López', clienteEmail: 'ana.lopez@correo.com', vendedorId: 'u-vend', mensaje: 'Hola, ¿el lote tiene acceso a alcantarillado? ¿Cuál es la cuota de mantenimiento?', estado: 'PENDIENTE', creadoEn: '2026-11-27T08:45:00Z' },
];

export const MOCK_ROLE_REQUESTS: RoleChangeRequest[] = [
  { id: 's1', usuarioId: 'u-ana', usuarioNombre: 'Ana López', usuarioEmail: 'ana.lopez@correo.com', nombreComercial: 'Bienes Raíces López', telefono: '7444-5566', motivo: 'Administro tres propiedades familiares en San Miguel y quiero publicarlas en la plataforma.', estado: 'PENDIENTE', creadoEn: '2026-11-26T14:00:00Z' },
];

export const MOCK_DOCUMENTS: LegalDocument[] = [
  { id: 'd1', propiedadId: '11', propiedadTitulo: 'Apartamento en Colonia Escalón', vendedorNombre: 'Brenda Martínez', tipo: 'Escritura', nombreArchivo: 'escritura-escalon.pdf', estado: 'PENDIENTE', subidoEn: '2026-11-25T10:05:00Z' },
  { id: 'd2', propiedadId: '13', propiedadTitulo: 'Casa en Sonsonate', vendedorNombre: 'José Ramírez', tipo: 'Solvencia municipal', nombreArchivo: 'solvencia-sonsonate.pdf', estado: 'PENDIENTE', subidoEn: '2026-11-26T10:05:00Z' },
  { id: 'd3', propiedadId: '1', propiedadTitulo: 'Casa en Colonia Molino', vendedorNombre: 'Brenda Martínez', tipo: 'Escritura', nombreArchivo: 'escritura-molino.pdf', estado: 'APROBADO', subidoEn: '2026-10-01T10:05:00Z' },
];

export const MOCK_AUDIT: AuditEntry[] = [
  { id: 'a1', fecha: '2026-11-27T08:46:00Z', usuario: 'ana.lopez@correo.com', accion: 'CONSULTA_ENVIADA', detalle: 'Lote en Santa Ana' },
  { id: 'a2', fecha: '2026-11-26T14:00:00Z', usuario: 'ana.lopez@correo.com', accion: 'SOLICITUD_ROL_CREADA', detalle: 'Solicita rol VENDEDOR' },
  { id: 'a3', fecha: '2026-11-26T10:05:00Z', usuario: 'jose.ramirez@correo.com', accion: 'PUBLICACION_CREADA', detalle: 'Casa en Sonsonate (MB-013)' },
  { id: 'a4', fecha: '2026-11-21T16:20:00Z', usuario: 'admin@inmobisv.com', accion: 'PUBLICACION_RECHAZADA', detalle: 'Terreno en La Unión (MB-012)' },
  { id: 'a5', fecha: '2026-11-15T11:00:00Z', usuario: 'admin@inmobisv.com', accion: 'USUARIO_SUSPENDIDO', detalle: 'luis.h@correo.com' },
];
