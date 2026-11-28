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
      body: { email: input.email, correo: input.email, password: input.password },
      token: null,
    });
    const session = toSession(raw ?? {});
    // Si la respuesta no trae el usuario completo, lo pedimos con la cookie recién creada.
    if (!session.user.id || !session.user.email) session.user = await this.me(session.token);
    return session;
  }

  async register(input: RegisterInput): Promise<AuthSession> {
    await apiRequest(endpoints.auth.register, {
      method: 'POST',
      body: { ...input, nombre: input.nombreCompleto, correo: input.email },
      token: null,
    });
    // Tras registrarse, iniciamos sesión para obtener la cookie.
    return this.login({ email: input.email, password: input.password });
  }

  async me(token?: string | null): Promise<User> {
    const raw = await apiRequest<Record<string, unknown>>(endpoints.auth.me, { token: token ?? undefined });
    const user = (raw?.user ?? raw?.usuario ?? raw) as unknown;
    return toUser(user);
  }

  async requestPasswordReset(email: string): Promise<void> {
    await apiRequest(endpoints.auth.passwordReset, { method: 'POST', body: { email, correo: email }, token: null });
  }

  async logout(): Promise<void> {
    try {
      await apiRequest(endpoints.auth.logout, { method: 'POST' });
    } catch {
      /* si la sesión ya expiró, no importa */
    }
  }
}
