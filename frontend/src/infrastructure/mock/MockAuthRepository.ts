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

  async logout(): Promise<void> {
    db().sessionUserId = null;
    save();
  }
}
