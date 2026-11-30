import type { AuthSession, LoginInput, RegisterInput, User } from '@/domain/entities/User';
import type { AuthRepository } from '@/domain/repositories/AuthRepository';
import { apiRequest } from '../http/apiClient';
import { endpoints } from '../http/endpoints';
import { toSession, toUser } from '../http/mappers';

/**
 * El backend crea una cookie HttpOnly al iniciar sesión. El navegador la envía
 * sola en cada petición (apiClient usa credentials: 'include').
 */
export class HttpAuthRepository implements AuthRepository {
  async login(input: LoginInput): Promise<AuthSession> {
    const raw = await apiRequest(endpoints.auth.login, {
      method: 'POST',
      // El backend rechaza (400) cualquier campo que no esté en su DTO.
      body: { correo: input.email, password: input.password },
      token: null,
    });
    const session = toSession(raw ?? {});
    // Si la respuesta no trae el usuario completo, lo pedimos con la cookie recién creada.
    if (!session.user.id || !session.user.email) session.user = await this.me(session.token);
    return session;
  }

  async register(input: RegisterInput): Promise<AuthSession> {
    const telefono = input.telefono?.trim();
    // El backend devuelve la sesión ya iniciada (con su cookie): no hace falta llamar a login.
    const raw = await apiRequest(endpoints.auth.registerClient, {
      method: 'POST',
      body: {
        nombreCompleto: input.nombreCompleto,
        correo: input.email,
        password: input.password,
        ...(telefono ? { telefono } : {}),
      },
      token: null,
    });
    const session = toSession(raw ?? {});
    if (!session.user.id || !session.user.email) session.user = await this.me(session.token);
    return session;
  }

  async me(token?: string | null): Promise<User> {
    const raw = await apiRequest<Record<string, unknown>>(endpoints.auth.me, { token: token ?? undefined });
    return toUser(raw);
  }

  /** El backend no tiene recuperación de contraseña. */
  async requestPasswordReset(): Promise<void> {
    throw new Error('La recuperación de contraseña aún no está disponible. Contacta al administrador.');
  }

  async sendWhatsappCode(telefono: string): Promise<{ enviadoA: string; codigoPrueba?: string }> {
    const raw = await apiRequest<Record<string, unknown>>(endpoints.auth.whatsappSend, { method: 'POST', body: { telefono } });
    return { enviadoA: telefono, codigoPrueba: (raw?.codigoPrueba as string | undefined) ?? undefined };
  }

  async verifyWhatsappCode(telefono: string, codigo: string): Promise<User> {
    const raw = await apiRequest<Record<string, unknown>>(endpoints.auth.whatsappVerify, {
      method: 'POST',
      body: { telefono, codigo },
    });
    return toUser((raw?.user ?? raw?.usuario ?? raw) as Record<string, unknown>);
  }

  async logout(): Promise<void> {
    try {
      await apiRequest(endpoints.auth.logout, { method: 'POST' });
    } catch {
      /* si la sesión ya expiró, no importa */
    }
  }
}
