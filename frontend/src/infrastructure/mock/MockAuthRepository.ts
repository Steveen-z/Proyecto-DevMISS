import type { AuthSession, LoginInput, RegisterInput, User } from '@/domain/entities/User';
import type { AuthRepository } from '@/domain/repositories/AuthRepository';
import { currentUser, db, delay, log, newId, save, stripPassword } from './MockDb';

/**
 * Autenticación simulada SOLO para desarrollo sin backend.
 * Usuarios de prueba (contraseña demo12345):
 *   cliente@inmobisv.com · vendedor@inmobisv.com · admin@inmobisv.com
 */
export class MockAuthRepository implements AuthRepository {
  async login({ email, password }: LoginInput): Promise<AuthSession> {
    await delay();
    const found = db().users.find((u) => u.email === email && u.password === password);
    if (!found) throw new Error('Correo o contraseña incorrectos.');
    if (found.estado === 'SUSPENDIDO') throw new Error('Tu cuenta está suspendida. Contacta al administrador.');
    db().sessionUserId = found.id;
    log('INICIO_SESION');
    save();
    return { user: stripPassword(found) };
  }

  async register(input: RegisterInput): Promise<AuthSession> {
    await delay();
    if (db().users.some((u) => u.email === input.email)) throw new Error('Ya existe una cuenta con ese correo.');
    const user = { id: newId('u-'), rol: 'CLIENTE' as const, estado: 'ACTIVO' as const, creadoEn: new Date().toISOString(), ...input };
    db().users.push(user);
    db().sessionUserId = user.id;
    log('USUARIO_REGISTRADO', user.email);
    save();
    return { user: stripPassword(user) };
  }

  async me(): Promise<User> {
    await delay(80);
    const u = currentUser();
    if (!u) throw new Error('Sin sesión.');
    return u;
  }

  async requestPasswordReset(email: string): Promise<void> {
    await delay();
    // Por seguridad no se revela si el correo existe; sólo se registra la solicitud.
    log('RECUPERACION_SOLICITADA', email);
    save();
  }

  async sendWhatsappCode(telefono: string): Promise<{ enviadoA: string; codigoPrueba: string }> {
    await delay(500);
    const u = currentUser();
    if (!u) throw new Error('Debes iniciar sesión.');
    const codigo = String(Math.floor(100000 + Math.random() * 900000));
    db().whatsappCodes[u.id] = { telefono, codigo, expira: Date.now() + 10 * 60 * 1000, intentos: 0 };
    save();
    // Modo de prueba: no hay WhatsApp real, así que el código se devuelve para mostrarlo en pantalla.
    return { enviadoA: telefono, codigoPrueba: codigo };
  }

  async verifyWhatsappCode(telefono: string, codigo: string): Promise<User> {
    await delay(400);
    const u = currentUser();
    if (!u) throw new Error('Debes iniciar sesión.');
    const entry = db().whatsappCodes[u.id];
    if (!entry || entry.telefono !== telefono) throw new Error('Primero solicita un código para este número.');
    if (Date.now() > entry.expira) throw new Error('El código expiró. Solicita uno nuevo.');
    if (entry.intentos >= 5) throw new Error('Demasiados intentos. Solicita un código nuevo.');
    if (entry.codigo !== codigo) {
      entry.intentos++;
      save();
      throw new Error('El código no es correcto.');
    }
    const stored = db().users.find((x) => x.id === u.id);
    if (stored) {
      stored.telefono = `${telefono.slice(0, 4)}-${telefono.slice(4)}`;
      stored.whatsappVerificado = true;
    }
    delete db().whatsappCodes[u.id];
    log('WHATSAPP_VERIFICADO', telefono);
    save();
    return currentUser() as User;
  }

  async logout(): Promise<void> {
    db().sessionUserId = null;
    save();
  }
}
