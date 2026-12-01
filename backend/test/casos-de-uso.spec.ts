/**
 * Pruebas unitarias de casos de uso (capa application) con repositorios falsos
 * en memoria: no usan base de datos, red ni NestJS en tiempo de ejecución.
 * Cubren los flujos principales: registro (P02), login, cambio de rol (P03),
 * cambio de precio (P11) y comparación de terrenos (P12).
 */
import 'reflect-metadata';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AuthUser } from '../src/shared/domain/auth-user';
import {
  BusinessRuleError,
  ConflictError,
  DomainError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../src/shared/domain/errors';
import { EmitirSesionService } from '../src/modules/auth/application/services/emitir-sesion.service';
import { IniciarSesionUseCase } from '../src/modules/auth/application/use-cases/iniciar-sesion.use-case';
import { RegistrarClienteUseCase } from '../src/modules/auth/application/use-cases/registrar-cliente.use-case';
import { PasswordHasher, TokenService } from '../src/modules/auth/domain/ports';
import { SesionRepository } from '../src/modules/auth/domain/sesion.repository';
import { NuevoUsuario, UsuarioRepository } from '../src/modules/auth/domain/usuario.repository';
import { UsuarioConCredenciales } from '../src/modules/auth/domain/usuario';
import { DatosPerfilAGuardar } from '../src/modules/auth/domain/perfil';
import { ActualizarPerfilUseCase } from '../src/modules/auth/application/use-cases/actualizar-perfil.use-case';
import { SolicitarCambioRolUseCase } from '../src/modules/cambio-rol/application/solicitar-cambio-rol.use-case';
import { ResolverSolicitudUseCase } from '../src/modules/cambio-rol/application/revisar-solicitudes.use-cases';
import { AvisoAlUsuario, CambioRolRepository } from '../src/modules/cambio-rol/domain/cambio-rol.repository';
import {
  DatosVendedorSolicitados,
  PerfilParaCambioRol,
  SolicitudCambioRol,
  SolicitudParaRevisar,
} from '../src/modules/cambio-rol/domain/solicitud-cambio-rol';
import { NuevaAuditoria } from '../src/shared/domain/auditoria';
import { EditarPublicacionUseCase } from '../src/modules/publicaciones/application/editar-publicacion.use-case';
import { EliminarFotografiaUseCase } from '../src/modules/publicaciones/application/gestionar-fotografias.use-cases';
import { CambiarEstadoUseCase } from '../src/modules/publicaciones/application/cambiar-estado.use-case';
import { AlternarFavoritoUseCase } from '../src/modules/favoritos/application/favoritos.use-cases';
import { FavoritoRepository } from '../src/modules/favoritos/domain/favorito.repository';
import { PublicacionParaFavorito } from '../src/modules/favoritos/domain/favorito';
import { ActualizarPrecioUseCase } from '../src/modules/publicaciones/application/actualizar-precio.use-case';
import { EstadoPublicacion, Publicacion } from '../src/modules/publicaciones/domain/publicacion';
import { AvisoCambioPrecio, PublicacionRepository } from '../src/modules/publicaciones/domain/publicacion.repository';
import { CrearComparacionUseCase } from '../src/modules/comparaciones/application/comparaciones.use-cases';
import { ComparacionRepository } from '../src/modules/comparaciones/domain/comparacion.repository';
import { TerrenoComparable } from '../src/modules/comparaciones/domain/comparacion';

/** Comprueba que la promesa falla con el tipo de error de dominio esperado y lo devuelve. */
async function rechaza<E extends DomainError>(promesa: Promise<unknown>, tipo: new (...a: never[]) => E): Promise<E> {
  try {
    await promesa;
  } catch (error) {
    assert.ok(error instanceof tipo, `se esperaba ${tipo.name} y llegó ${(error as Error)?.name}: ${(error as Error)?.message}`);
    return error;
  }
  assert.fail(`se esperaba ${tipo.name} y la operación terminó bien`);
}

// ============================================================ Auth: dobles

class HasherFalso implements PasswordHasher {
  comparaciones = 0;
  async hash(plano: string) {
    return `hash:${plano}`;
  }
  async comparar(plano: string, hash: string) {
    this.comparaciones++;
    return hash === `hash:${plano}`;
  }
}

class TokensFalsos implements TokenService {
  private n = 0;
  firmar(idUsuario: number) {
    return `token-${idUsuario}-${++this.n}`;
  }
  verificar(): { idUsuario: number } {
    throw new Error('no se usa');
  }
  hash(token: string) {
    return `sha:${token}`;
  }
}

class SesionesEnMemoria implements SesionRepository {
  creadas: { idUsuario: number; tokenHash: string; fechaExpiracion: Date }[] = [];
  async crear(datos: { idUsuario: number; tokenHash: string; fechaExpiracion: Date }) {
    this.creadas.push(datos);
    return this.creadas.length;
  }
  async buscarActivaPorHash() {
    return null;
  }
  async finalizar() {}
}

class UsuariosEnMemoria implements UsuarioRepository {
  filas: UsuarioConCredenciales[] = [];
  async existePorCorreo(correo: string) {
    return this.filas.some((u) => u.correo === correo);
  }
  async existeDui() {
    return false;
  }
  async crearCliente(d: NuevoUsuario) {
    const fila: UsuarioConCredenciales = {
      idUsuario: this.filas.length + 1,
      nombreCompleto: d.nombreCompleto,
      correo: d.correo,
      telefono: d.telefono,
      telefonoVerificado: false,
      rol: 'CLIENTE',
      estadoCuenta: 'ACTIVA',
      fechaRegistro: new Date(),
      idCliente: this.filas.length + 1,
      idVendedor: null,
      passwordHash: d.passwordHash,
    };
    this.filas.push(fila);
    const { passwordHash: _p, ...publico } = fila;
    return publico;
  }
  async crearVendedor(): Promise<never> {
    throw new Error('no se usa');
  }
  async buscarConCredencialesPorCorreo(correo: string) {
    return this.filas.find((u) => u.correo === correo) ?? null;
  }
  async buscarPorId(id: number) {
    return this.filas.find((u) => u.idUsuario === id) ?? null;
  }
  async actualizarPerfil(id: number, datos: DatosPerfilAGuardar) {
    const fila = this.filas.find((u) => u.idUsuario === id)!;
    Object.assign(fila, datos);
    const { passwordHash: _p, ...publico } = fila;
    return publico;
  }
}

function montarAuth() {
  const usuarios = new UsuariosEnMemoria();
  const hasher = new HasherFalso();
  const sesiones = new SesionesEnMemoria();
  const emitir = new EmitirSesionService(new TokensFalsos(), sesiones, 3600);
  return {
    usuarios,
    hasher,
    sesiones,
    registrar: new RegistrarClienteUseCase(usuarios, hasher, emitir),
    login: new IniciarSesionUseCase(usuarios, hasher, emitir),
    perfil: new ActualizarPerfilUseCase(usuarios),
  };
}

// ============================================================ P02 registro

describe('P02 - RegistrarClienteUseCase', () => {
  it('crea el cliente, guarda solo el hash y abre sesión guardando el hash del token', async () => {
    const { registrar, usuarios, sesiones } = montarAuth();
    const r = await registrar.execute({
      nombreCompleto: '  Ana Pérez ',
      correo: ' Ana@Correo.SV ',
      password: 'Clave12345',
      telefono: '7000-1234',
    });
    assert.equal(r.usuario.rol, 'CLIENTE');
    assert.equal(r.usuario.correo, 'ana@correo.sv');
    assert.equal(r.usuario.nombreCompleto, 'Ana Pérez');
    assert.equal(r.usuario.telefono, '70001234');
    assert.equal('passwordHash' in r.usuario, false);
    assert.notEqual(usuarios.filas[0].passwordHash, 'Clave12345');
    assert.ok(r.token);
    assert.equal(sesiones.creadas.length, 1);
    assert.equal(sesiones.creadas[0].tokenHash, `sha:${r.token}`);
    assert.ok(r.expiraEn.getTime() > Date.now());
  });

  it('rechaza un correo ya registrado (409) sin importar mayúsculas', async () => {
    const { registrar, usuarios } = montarAuth();
    await registrar.execute({ nombreCompleto: 'Ana', correo: 'ana@correo.sv', password: 'Clave12345' });
    await rechaza(
      registrar.execute({ nombreCompleto: 'Otra', correo: 'ANA@correo.sv', password: 'Clave12345' }),
      ConflictError,
    );
    assert.equal(usuarios.filas.length, 1);
  });

  it('rechaza un teléfono inválido (422) sin crear el usuario', async () => {
    const { registrar, usuarios } = montarAuth();
    await rechaza(
      registrar.execute({ nombreCompleto: 'Ana', correo: 'a@b.sv', password: 'Clave12345', telefono: '123' }),
      BusinessRuleError,
    );
    assert.equal(usuarios.filas.length, 0);
  });
});

// ============================================================ Login

describe('Auth - IniciarSesionUseCase', () => {
  it('con credenciales correctas devuelve token y no expone el hash', async () => {
    const { registrar, login } = montarAuth();
    await registrar.execute({ nombreCompleto: 'Ana', correo: 'ana@correo.sv', password: 'Clave12345' });
    const r = await login.execute({ correo: 'ANA@correo.sv', password: 'Clave12345' });
    assert.ok(r.token);
    assert.equal('passwordHash' in r.usuario, false);
  });

  it('contraseña incorrecta o correo inexistente -> 401 con el mismo mensaje', async () => {
    const { registrar, login, hasher } = montarAuth();
    await registrar.execute({ nombreCompleto: 'Ana', correo: 'ana@correo.sv', password: 'Clave12345' });
    const e1 = await rechaza(login.execute({ correo: 'ana@correo.sv', password: 'Otra12345' }), UnauthorizedError);
    const e2 = await rechaza(login.execute({ correo: 'nadie@correo.sv', password: 'Clave12345' }), UnauthorizedError);
    assert.equal(e1.message, e2.message);
    // También se compara contra un hash cuando el correo no existe (evita enumerar cuentas por tiempo).
    assert.equal(hasher.comparaciones, 2);
  });

  it('cuenta bloqueada -> 403 y no abre sesión', async () => {
    const { registrar, login, usuarios, sesiones } = montarAuth();
    await registrar.execute({ nombreCompleto: 'Ana', correo: 'ana@correo.sv', password: 'Clave12345' });
    usuarios.filas[0].estadoCuenta = 'BLOQUEADA';
    await rechaza(login.execute({ correo: 'ana@correo.sv', password: 'Clave12345' }), ForbiddenError);
    assert.equal(sesiones.creadas.length, 1); // solo la del registro
  });
});

// ============================================================ Perfil propio

describe('Perfil - ActualizarPerfilUseCase', () => {
  const sesion = (idUsuario: number, rol: AuthUser['rol'] = 'CLIENTE'): AuthUser => ({
    idUsuario, idSesion: 1, nombreCompleto: '', correo: '', rol, idCliente: idUsuario, idVendedor: null,
  });

  it('cambia nombre y teléfono normalizado; el teléfono nuevo queda sin verificar', async () => {
    const { registrar, perfil, usuarios } = montarAuth();
    await registrar.execute({ nombreCompleto: 'Ana', correo: 'a@b.sv', password: 'Clave12345', telefono: '7000-1234' });
    usuarios.filas[0].telefonoVerificado = true;
    const r = await perfil.execute({ user: sesion(1), nombreCompleto: '  Ana María ', telefono: '7111 2222' });
    assert.equal(r.nombreCompleto, 'Ana María');
    assert.equal(r.telefono, '71112222');
    assert.equal(r.telefonoVerificado, false);
  });

  it('teléfono inválido, nombre corto o sin cambios -> 422', async () => {
    const { registrar, perfil } = montarAuth();
    await registrar.execute({ nombreCompleto: 'Ana', correo: 'a@b.sv', password: 'Clave12345' });
    await rechaza(perfil.execute({ user: sesion(1), telefono: '123' }), BusinessRuleError);
    await rechaza(perfil.execute({ user: sesion(1), nombreCompleto: 'A' }), BusinessRuleError);
    await rechaza(perfil.execute({ user: sesion(1) }), BusinessRuleError);
  });

  it('un vendedor no puede borrar su teléfono; un cliente sí', async () => {
    const { registrar, perfil, usuarios } = montarAuth();
    await registrar.execute({ nombreCompleto: 'Ana', correo: 'a@b.sv', password: 'Clave12345', telefono: '70001234' });
    usuarios.filas[0].rol = 'VENDEDOR';
    await rechaza(perfil.execute({ user: sesion(1, 'VENDEDOR'), telefono: null }), BusinessRuleError);
    usuarios.filas[0].rol = 'CLIENTE';
    const r = await perfil.execute({ user: sesion(1), telefono: '' });
    assert.equal(r.telefono, null);
  });

  it('solo modifica la fila del usuario de la sesión', async () => {
    const { registrar, perfil, usuarios } = montarAuth();
    await registrar.execute({ nombreCompleto: 'Ana', correo: 'a@b.sv', password: 'Clave12345' });
    await registrar.execute({ nombreCompleto: 'Beto', correo: 'b@b.sv', password: 'Clave12345' });
    await perfil.execute({ user: sesion(2), nombreCompleto: 'Beto Cambiado' });
    assert.equal(usuarios.filas[0].nombreCompleto, 'Ana');
    assert.equal(usuarios.filas[1].nombreCompleto, 'Beto Cambiado');
  });
});

// ============================================================ P03 cambio de rol

class CambioRolEnMemoria implements CambioRolRepository {
  pendientes: { idUsuario: number; datos: DatosVendedorSolicitados }[] = [];
  rechazos: { idUsuario: number; pendientes: string[] }[] = [];
  resueltas: { idSolicitud: number; decision: { estado: string; observaciones: string | null }; aviso: AvisoAlUsuario; auditoria: NuevaAuditoria }[] = [];
  duisUsados = new Set<string>();
  yaTienePendiente = false;
  solicitud: SolicitudParaRevisar | null = { idSolicitud: 10, idUsuario: 1, estado: 'PENDIENTE' };
  resultadoResolver: 'OK' | 'CONFLICTO' | 'NO_EXISTE' = 'OK';
  constructor(public perfil: PerfilParaCambioRol | null) {}
  async obtenerPerfil() {
    return this.perfil;
  }
  async duiEnUso(dui: string) {
    return this.duisUsados.has(dui);
  }
  async tieneSolicitudPendiente() {
    return this.yaTienePendiente;
  }
  async crearPendiente(idUsuario: number, datos: DatosVendedorSolicitados): Promise<SolicitudCambioRol> {
    this.pendientes.push({ idUsuario, datos });
    return {
      idSolicitud: 10,
      fechaSolicitud: new Date(),
      estado: 'PENDIENTE',
      requisitosPendientes: null,
      fechaResolucion: null,
      observaciones: null,
    };
  }
  async registrarRechazo(idUsuario: number, pendientes: string[]) {
    this.rechazos.push({ idUsuario, pendientes });
  }
  async listarSolicitudes() {
    return [];
  }
  async listarParaAdmin() {
    return { items: [], total: 0 };
  }
  async buscarParaRevisar() {
    return this.solicitud;
  }
  async resolver(
    idSolicitud: number,
    decision: { estado: string; observaciones: string | null },
    aviso: AvisoAlUsuario,
    auditoria: NuevaAuditoria,
  ) {
    if (this.resultadoResolver === 'OK') this.resueltas.push({ idSolicitud, decision, aviso, auditoria });
    return this.resultadoResolver;
  }
}

const perfilCliente = (telefono: string | null): PerfilParaCambioRol => ({
  idUsuario: 1,
  nombreCompleto: 'Ana Pérez',
  telefono,
  rol: 'CLIENTE',
  idVendedor: null,
});

describe('P03 - SolicitarCambioRolUseCase', () => {
  it('con requisitos completos queda PENDIENTE (no cambia el rol; WhatsApp tomado del teléfono)', async () => {
    const repo = new CambioRolEnMemoria(perfilCliente('7000-1234'));
    const r = await new SolicitarCambioRolUseCase(repo).execute({ idUsuario: 1, dui: '01234567-8' });
    assert.equal(r.estado, 'PENDIENTE');
    assert.equal(repo.pendientes[0].datos.numeroWhatsapp, '70001234');
    assert.equal(repo.rechazos.length, 0);
    assert.equal(repo.resueltas.length, 0);
  });

  it('sin DUI ni teléfono -> 422 con requisitosPendientes, registra el rechazo y no crea solicitud', async () => {
    const repo = new CambioRolEnMemoria(perfilCliente(null));
    const e = await rechaza(new SolicitarCambioRolUseCase(repo).execute({ idUsuario: 1 }), BusinessRuleError);
    const pendientes = (e.details as { requisitosPendientes: string[] }).requisitosPendientes;
    assert.equal(pendientes.length, 3); // teléfono, DUI, WhatsApp
    assert.equal(repo.pendientes.length, 0);
    assert.deepEqual(repo.rechazos[0].pendientes, pendientes);
  });

  it('el cliente sin teléfono puede completarlo en la misma solicitud', async () => {
    const repo = new CambioRolEnMemoria(perfilCliente(null));
    await new SolicitarCambioRolUseCase(repo).execute({ idUsuario: 1, dui: '01234567-8', telefono: '7111 2222' });
    assert.equal(repo.pendientes[0].datos.telefono, '71112222');
    assert.equal(repo.pendientes[0].datos.numeroWhatsapp, '71112222');
  });

  it('DUI usado por otra cuenta -> 422', async () => {
    const repo = new CambioRolEnMemoria(perfilCliente('7000-1234'));
    repo.duisUsados.add('01234567-8');
    const e = await rechaza(
      new SolicitarCambioRolUseCase(repo).execute({ idUsuario: 1, dui: '01234567-8' }),
      BusinessRuleError,
    );
    assert.match(JSON.stringify(e.details), /DUI ya está registrado/);
    assert.equal(repo.pendientes.length, 0);
  });

  it('con una solicitud en revisión -> 409', async () => {
    const repo = new CambioRolEnMemoria(perfilCliente('7000-1234'));
    repo.yaTienePendiente = true;
    await rechaza(new SolicitarCambioRolUseCase(repo).execute({ idUsuario: 1, dui: '01234567-8' }), ConflictError);
    assert.equal(repo.pendientes.length, 0);
  });

  it('ya vendedor -> 409; administrador -> 403', async () => {
    const vendedor = new CambioRolEnMemoria({ ...perfilCliente('70001234'), rol: 'VENDEDOR', idVendedor: 3 });
    await rechaza(new SolicitarCambioRolUseCase(vendedor).execute({ idUsuario: 1, dui: '01234567-8' }), ConflictError);
    const admin = new CambioRolEnMemoria({ ...perfilCliente('70001234'), rol: 'ADMIN' });
    await rechaza(new SolicitarCambioRolUseCase(admin).execute({ idUsuario: 1, dui: '01234567-8' }), ForbiddenError);
  });
});

describe('P03 - ResolverSolicitudUseCase (revisión del ADMIN)', () => {
  const adminUser = { idUsuario: 99, idSesion: 1, nombreCompleto: 'Admin', correo: 'a@a.sv', rol: 'ADMIN' } as AuthUser;

  it('aprobar: resuelve, avisa al usuario y audita SOLICITUD_APROBADA', async () => {
    const repo = new CambioRolEnMemoria(perfilCliente('70001234'));
    const r = await new ResolverSolicitudUseCase(repo).execute({ actor: adminUser, idSolicitud: 10, estado: 'APROBADA' });
    assert.equal(r.estado, 'APROBADA');
    const [hecho] = repo.resueltas;
    assert.equal(hecho.aviso.idUsuario, 1);
    assert.equal(hecho.aviso.tipo, 'SOLICITUD_ROL_APROBADA');
    assert.equal(hecho.auditoria.accion, 'SOLICITUD_APROBADA');
    assert.equal(hecho.auditoria.entidad, 'SOLICITUD');
    assert.equal(hecho.auditoria.idActor, 99);
  });

  it('rechazar sin observaciones -> 422 y no se toca nada', async () => {
    const repo = new CambioRolEnMemoria(perfilCliente('70001234'));
    await rechaza(
      new ResolverSolicitudUseCase(repo).execute({ actor: adminUser, idSolicitud: 10, estado: 'RECHAZADA', observaciones: '  ' }),
      BusinessRuleError,
    );
    assert.equal(repo.resueltas.length, 0);
  });

  it('rechazar con observaciones: el usuario recibe el motivo', async () => {
    const repo = new CambioRolEnMemoria(perfilCliente('70001234'));
    await new ResolverSolicitudUseCase(repo).execute({
      actor: adminUser,
      idSolicitud: 10,
      estado: 'RECHAZADA',
      observaciones: 'El DUI no coincide con el nombre',
    });
    assert.match(repo.resueltas[0].aviso.mensaje, /El DUI no coincide/);
    assert.equal(repo.resueltas[0].auditoria.accion, 'SOLICITUD_RECHAZADA');
  });

  it('ya resuelta -> 422; inexistente -> 404; resuelta por otro admin a la vez -> 409', async () => {
    const resuelta = new CambioRolEnMemoria(perfilCliente('70001234'));
    resuelta.solicitud = { idSolicitud: 10, idUsuario: 1, estado: 'APROBADA' };
    await rechaza(new ResolverSolicitudUseCase(resuelta).execute({ actor: adminUser, idSolicitud: 10, estado: 'APROBADA' }), BusinessRuleError);

    const noExiste = new CambioRolEnMemoria(perfilCliente('70001234'));
    noExiste.solicitud = null;
    await rechaza(new ResolverSolicitudUseCase(noExiste).execute({ actor: adminUser, idSolicitud: 10, estado: 'APROBADA' }), NotFoundError);

    const carrera = new CambioRolEnMemoria(perfilCliente('70001234'));
    carrera.resultadoResolver = 'CONFLICTO';
    await rechaza(new ResolverSolicitudUseCase(carrera).execute({ actor: adminUser, idSolicitud: 10, estado: 'APROBADA' }), ConflictError);
  });
});

// ============================================================ P11 precio

const vendedorUser = (idVendedor: number, idUsuario = 100): AuthUser => ({
  idUsuario,
  idSesion: 1,
  nombreCompleto: 'Vendedor',
  correo: 'v@v.sv',
  rol: 'VENDEDOR',
  idCliente: idUsuario,
  idVendedor,
});

function publicacion(estado: EstadoPublicacion, precio = 25000): Publicacion {
  return {
    idPublicacion: 7,
    idVendedor: 1,
    titulo: 'Terreno en San Miguel',
    descripcion: 'Terreno plano',
    tipoOperacion: 'VENTA',
    tipoPropiedad: 'TERRENO',
    casa: null,
    motivoRechazo: null,
    precio,
    estado,
    fechaPublicacion: new Date(),
    fechaActualizacion: new Date(),
    terreno: { idTerreno: 1, areaM2: 500, largoM: null, anchoM: null, tipoTerreno: null, caracteristicas: null },
    ubicacion: {
      departamento: 'San Miguel',
      municipio: 'San Miguel',
      distrito: null,
      direccionDetalle: null,
      latitud: null,
      longitud: null,
      latitudPublica: null,
      longitudPublica: null,
    },
    fotografias: [],
    vendedor: {
      idVendedor: 1,
      idUsuario: 100,
      nombre: 'Vendedor',
      telefono: null,
      numeroWhatsapp: null,
      estadoVerificacion: 'PENDIENTE',
      estadoCuenta: 'ACTIVA',
    },
  };
}

/**
 * Solo implementa lo que usa ActualizarPrecioUseCase. Simula la transacción del repositorio:
 * aplica precio + historial + avisos juntos, o nada si `falla` está activo.
 */
function repoPrecio(pub: Publicacion, interesados: number[] = [5, 6, 100]) {
  const historial: { anterior: number; nuevo: number }[] = [];
  const avisos: { idUsuario: number; titulo: string; mensaje: string }[] = [];
  const estado = { falla: false };
  const repo = {
    async buscarPorId(id: number) {
      return id === pub.idPublicacion ? pub : null;
    },
    async registrarCambioPrecio(_id: number, nuevo: number, aviso: AvisoCambioPrecio) {
      const anterior = pub.precio;
      if (anterior === nuevo) return { precioAnterior: anterior, huboCambio: false, avisosCreados: 0 };
      const texto = aviso.decidir({ titulo: pub.titulo, estado: pub.estado, precioAnterior: anterior });
      const destinatarios = texto ? interesados.filter((u) => u !== aviso.excluirIdUsuario) : [];
      if (estado.falla) throw new Error('fallo al insertar notificaciones'); // la transacción se revierte entera
      pub.precio = nuevo;
      historial.push({ anterior, nuevo });
      for (const idUsuario of destinatarios) avisos.push({ idUsuario, ...texto! });
      return { precioAnterior: anterior, huboCambio: true, avisosCreados: destinatarios.length };
    },
  } as unknown as PublicacionRepository;
  return { repo, historial, avisos, estado };
}

describe('P11 - ActualizarPrecioUseCase', () => {
  it('baja de precio: registra historial y avisa a los interesados excluyendo al vendedor', async () => {
    const { repo, historial, avisos } = repoPrecio(publicacion('ACTIVA'));
    const r = await new ActualizarPrecioUseCase(repo).execute({ user: vendedorUser(1), idPublicacion: 7, nuevoPrecio: 22000 });
    assert.deepEqual(r, { idPublicacion: 7, precioAnterior: 25000, precioNuevo: 22000, bajoElPrecio: true, clientesNotificados: 2 });
    assert.deepEqual(historial, [{ anterior: 25000, nuevo: 22000 }]);
    assert.deepEqual(avisos.map((a) => a.idUsuario), [5, 6]); // 100 es el vendedor
    assert.match(avisos[0].mensaje, /\$25,000\.00 a \$22,000\.00/);
  });

  it('subida de precio: también avisa; publicación pausada: registra historial pero no avisa', async () => {
    const sube = repoPrecio(publicacion('ACTIVA'));
    const rs = await new ActualizarPrecioUseCase(sube.repo).execute({ user: vendedorUser(1), idPublicacion: 7, nuevoPrecio: 30000 });
    assert.equal(rs.clientesNotificados, 2);
    assert.match(sube.avisos[0].titulo, /Subió el precio/);
    const pausada = repoPrecio(publicacion('PAUSADA'));
    const r = await new ActualizarPrecioUseCase(pausada.repo).execute({ user: vendedorUser(1), idPublicacion: 7, nuevoPrecio: 1000 });
    assert.equal(sube.historial.length, 1);
    assert.equal(pausada.historial.length, 1);
    assert.equal(r.clientesNotificados, 0);
    assert.equal(pausada.avisos.length, 0);
  });

  it('precio igual -> 422; publicación vendida -> 422; publicación ajena -> 403', async () => {
    const igual = repoPrecio(publicacion('ACTIVA'));
    await rechaza(
      new ActualizarPrecioUseCase(igual.repo).execute({ user: vendedorUser(1), idPublicacion: 7, nuevoPrecio: 25000 }),
      BusinessRuleError,
    );
    const vendida = repoPrecio(publicacion('VENDIDA'));
    await rechaza(
      new ActualizarPrecioUseCase(vendida.repo).execute({ user: vendedorUser(1), idPublicacion: 7, nuevoPrecio: 1 }),
      BusinessRuleError,
    );
    const ajena = repoPrecio(publicacion('ACTIVA'));
    await rechaza(
      new ActualizarPrecioUseCase(ajena.repo).execute({ user: vendedorUser(2, 200), idPublicacion: 7, nuevoPrecio: 1 }),
      ForbiddenError,
    );
    assert.equal(vendida.historial.length + ajena.historial.length, 0);
  });

  it('si falla la creación de avisos el error se propaga y no queda nada a medias', async () => {
    const pub = publicacion('ACTIVA');
    const { repo, historial, avisos, estado } = repoPrecio(pub);
    estado.falla = true;
    await assert.rejects(
      new ActualizarPrecioUseCase(repo).execute({ user: vendedorUser(1), idPublicacion: 7, nuevoPrecio: 20000 }),
      /fallo al insertar notificaciones/,
    );
    assert.equal(pub.precio, 25000);
    assert.equal(historial.length + avisos.length, 0);
  });
});

// ============================================================ P12 comparación

const terreno = (id: number, precio: number, area: number, extra: Partial<TerrenoComparable> = {}): TerrenoComparable => ({
  idPublicacion: id,
  titulo: `Terreno ${id}`,
  tipoOperacion: 'VENTA',
  tipoPropiedad: 'TERRENO',
  habitaciones: null,
  banos: null,
  areaConstruidaM2: null,
  precio,
  estado: 'ACTIVA',
  disponible: true,
  areaM2: area,
  largoM: null,
  anchoM: null,
  tipoTerreno: null,
  caracteristicas: null,
  departamento: 'San Miguel',
  municipio: 'San Miguel',
  distrito: null,
  portadaUrl: null,
  precioPorM2: Math.round((precio / area) * 100) / 100,
  ...extra,
});

class ComparacionesEnMemoria implements ComparacionRepository {
  guardadas: { idCliente: number; ids: number[] }[] = [];
  constructor(private readonly terrenos: TerrenoComparable[]) {}
  async obtenerTerrenos(ids: number[]) {
    return ids.flatMap((id) => this.terrenos.filter((t) => t.idPublicacion === id));
  }
  async crear(idCliente: number, ids: number[]) {
    this.guardadas.push({ idCliente, ids });
    return { idComparacion: this.guardadas.length, fechaCreacion: new Date(), idsPublicaciones: ids };
  }
  async buscarPorId() {
    return null;
  }
  async listar() {
    return [];
  }
}

const clienteUser: AuthUser = {
  idUsuario: 5,
  idSesion: 1,
  nombreCompleto: 'Cliente',
  correo: 'c@c.sv',
  rol: 'CLIENTE',
  idCliente: 9,
  idVendedor: null,
};

describe('P12 - CrearComparacionUseCase', () => {
  const base = [
    terreno(1, 20000, 400), // 50 $/m²
    terreno(2, 15000, 500), // 30 $/m²
    terreno(3, 30000, 1000), // 30 $/m² empatado, mayor área
    terreno(4, 300, 800, { tipoOperacion: 'RENTA' }),
    terreno(5, 10000, 200, { estado: 'PAUSADA', disponible: false }),
  ];

  it('compara 3 terrenos de venta, guarda la comparación y calcula el resumen', async () => {
    const repo = new ComparacionesEnMemoria(base);
    const r = await new CrearComparacionUseCase(repo).execute({ user: clienteUser, idsPublicaciones: [1, 2, 3, 2] });
    assert.deepEqual(repo.guardadas, [{ idCliente: 9, ids: [1, 2, 3] }]);
    assert.equal(r.terrenos.length, 3);
    assert.deepEqual(r.resumen, { menorPrecio: 2, mayorArea: 3, menorPrecioPorM2: 2 });
  });

  it('1 terreno o más de 4 -> 422 sin guardar', async () => {
    const repo = new ComparacionesEnMemoria(base);
    const uc = new CrearComparacionUseCase(repo);
    await rechaza(uc.execute({ user: clienteUser, idsPublicaciones: [1] }), BusinessRuleError);
    await rechaza(uc.execute({ user: clienteUser, idsPublicaciones: [1, 2, 3, 4, 5] }), BusinessRuleError);
    assert.equal(repo.guardadas.length, 0);
  });

  it('venta vs renta -> 422; terreno pausado o inexistente -> 422 con idsNoDisponibles', async () => {
    const repo = new ComparacionesEnMemoria(base);
    const uc = new CrearComparacionUseCase(repo);
    await rechaza(uc.execute({ user: clienteUser, idsPublicaciones: [1, 4] }), BusinessRuleError);
    const e = await rechaza(uc.execute({ user: clienteUser, idsPublicaciones: [1, 5, 99] }), BusinessRuleError);
    assert.deepEqual(e.details, { idsNoDisponibles: [5, 99] });
    assert.equal(repo.guardadas.length, 0);
  });

  it('no mezcla tipos de inmueble: CASA con TERRENO -> 422; dos casas -> resumen con habitaciones', async () => {
    const casa = (id: number, precio: number, hab: number, construida: number) =>
      terreno(id, precio, 300, { tipoPropiedad: 'CASA', habitaciones: hab, banos: 2, areaConstruidaM2: construida });
    const repo = new ComparacionesEnMemoria([...base, casa(10, 90000, 3, 120), casa(11, 85000, 4, 100)]);
    const uc = new CrearComparacionUseCase(repo);
    const e = await rechaza(uc.execute({ user: clienteUser, idsPublicaciones: [1, 10] }), BusinessRuleError);
    assert.deepEqual((e.details as { tiposPropiedad: string[] }).tiposPropiedad.sort(), ['CASA', 'TERRENO']);
    const r = await uc.execute({ user: clienteUser, idsPublicaciones: [10, 11] });
    assert.deepEqual(r.resumen, { menorPrecio: 11, mayorArea: 10, menorPrecioPorM2: 11, masHabitaciones: 11, mayorAreaConstruida: 10 });
  });

  it('usuario sin perfil de cliente -> 403', async () => {
    const uc = new CrearComparacionUseCase(new ComparacionesEnMemoria(base));
    await rechaza(uc.execute({ user: { ...clienteUser, idCliente: null }, idsPublicaciones: [1, 2] }), ForbiddenError);
  });
});

// ============================================================ Vendedor como comprador

class FavoritosEnMemoria implements FavoritoRepository {
  guardados = new Set<string>();
  constructor(private pub: PublicacionParaFavorito | null) {}
  async obtenerPublicacion() {
    return this.pub;
  }
  async existe(idCliente: number, idPublicacion: number) {
    return this.guardados.has(`${idCliente}:${idPublicacion}`);
  }
  async crear(idCliente: number, idPublicacion: number) {
    this.guardados.add(`${idCliente}:${idPublicacion}`);
  }
  async eliminar(idCliente: number, idPublicacion: number) {
    return this.guardados.delete(`${idCliente}:${idPublicacion}`);
  }
  async listar() {
    return [];
  }
}

describe('P10 - AlternarFavoritoUseCase (vendedor que compra)', () => {
  const vendedor: AuthUser = { idUsuario: 9, idSesion: 1, nombreCompleto: 'V', correo: 'v@x.sv', rol: 'VENDEDOR', idCliente: 90, idVendedor: 5 };
  const pub = (idVendedor: number): PublicacionParaFavorito => ({ idPublicacion: 3, estado: 'ACTIVA', precio: 1000, idVendedor });

  it('un vendedor puede guardar la publicación de otro vendedor', async () => {
    const r = await new AlternarFavoritoUseCase(new FavoritosEnMemoria(pub(6))).execute({ user: vendedor, idPublicacion: 3 });
    assert.equal(r.agregado, true);
  });

  it('no puede guardar su propia publicación (422)', async () => {
    await rechaza(new AlternarFavoritoUseCase(new FavoritosEnMemoria(pub(5))).execute({ user: vendedor, idPublicacion: 3 }), BusinessRuleError);
  });
});

// ============================================================ P09 - Editar publicación

describe('P09 - EditarPublicacionUseCase y fotos', () => {
  const dueno = vendedorUser(1);
  const repoEdicion = (pub: Publicacion) => {
    const cambios: unknown[] = [];
    const eliminadas: number[] = [];
    const repo = {
      async buscarPorId(id: number) {
        return id === pub.idPublicacion ? pub : null;
      },
      async actualizar(_id: number, c: unknown) {
        cambios.push(c);
        return pub;
      },
      async eliminarFotografia(_id: number, idFoto: number) {
        eliminadas.push(idFoto);
        return true;
      },
    } as unknown as PublicacionRepository;
    return { repo, cambios, eliminadas };
  };
  const foto = (id: number) => ({ idFotografia: id, urlImagen: `u${id}`, descripcion: null, orden: id, esPortada: id === 1 });

  it('solo cambia título y descripción (recortados)', async () => {
    const { repo, cambios } = repoEdicion(publicacion('ACTIVA'));
    await new EditarPublicacionUseCase(repo).execute({ user: dueno, idPublicacion: 7, titulo: '  Nuevo título  ', descripcion: 'Una descripción nueva' });
    assert.deepEqual(cambios, [{ titulo: 'Nuevo título', descripcion: 'Una descripción nueva' }]);
  });

  it('sin cambios -> 422; vendida -> 422; de otro vendedor -> 403', async () => {
    await rechaza(new EditarPublicacionUseCase(repoEdicion(publicacion('ACTIVA')).repo).execute({ user: dueno, idPublicacion: 7 }), BusinessRuleError);
    await rechaza(new EditarPublicacionUseCase(repoEdicion(publicacion('VENDIDA')).repo).execute({ user: dueno, idPublicacion: 7, titulo: 'Otro título' }), BusinessRuleError);
    await rechaza(new EditarPublicacionUseCase(repoEdicion(publicacion('ACTIVA')).repo).execute({ user: vendedorUser(2), idPublicacion: 7, titulo: 'Otro título' }), ForbiddenError);
  });

  it('no se puede borrar la última foto, ni siquiera en una publicación pendiente', async () => {
    const pendiente = { ...publicacion('PENDIENTE'), fotografias: [foto(1)] };
    const { repo, eliminadas } = repoEdicion(pendiente);
    await rechaza(new EliminarFotografiaUseCase(repo).execute({ user: dueno, idPublicacion: 7, idFotografia: 1 }), BusinessRuleError);
    assert.deepEqual(eliminadas, []);

    const conDos = repoEdicion({ ...publicacion('ACTIVA'), fotografias: [foto(1), foto(2)] });
    await new EliminarFotografiaUseCase(conDos.repo).execute({ user: dueno, idPublicacion: 7, idFotografia: 2 });
    assert.deepEqual(conDos.eliminadas, [2]);
  });
});

// ============================================================ P09 - Avisos de cambio de estado

describe('P09 - CambiarEstadoUseCase avisa a quienes guardaron la publicación', () => {
  const repoEstado = (pub: Publicacion) => {
    const avisos: unknown[] = [];
    const repo = {
      async buscarPorId() {
        return pub;
      },
      async cambiarEstado(_id: number, _desde: string, _hacia: string, aviso?: unknown) {
        if (aviso) avisos.push(aviso);
        return { aplicado: true, avisosCreados: aviso ? 3 : 0 };
      },
    } as unknown as PublicacionRepository;
    return { repo, avisos };
  };
  const conFoto = (estado: EstadoPublicacion) => ({ ...publicacion(estado), fotografias: [{ idFotografia: 1, urlImagen: 'u', descripcion: null, orden: 1, esPortada: true }] });

  it('pausar: aviso CAMBIO_ESTADO sin incluir al vendedor', async () => {
    const { repo, avisos } = repoEstado(conFoto('ACTIVA'));
    const r = await new CambiarEstadoUseCase(repo).execute({ user: vendedorUser(1), idPublicacion: 7, accion: 'PAUSAR' });
    assert.equal(r.clientesNotificados, 3);
    assert.deepEqual(avisos[0], {
      excluirIdUsuario: 100,
      tipo: 'CAMBIO_ESTADO',
      titulo: 'Una propiedad que guardaste ya no está disponible por ahora',
      mensaje: '"Terreno en San Miguel" fue pausada por el vendedor.',
    });
  });

  it('marcar vendida también avisa', async () => {
    const { repo, avisos } = repoEstado(conFoto('PAUSADA'));
    await new CambiarEstadoUseCase(repo).execute({ user: vendedorUser(1), idPublicacion: 7, accion: 'MARCAR_VENDIDA' });
    assert.equal(avisos.length, 1);
  });
});
