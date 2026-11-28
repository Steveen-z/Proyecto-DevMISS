import type { AuthSession, LoginInput, RegisterInput, User } from '../entities/User';

export interface AuthRepository {
  login(input: LoginInput): Promise<AuthSession>;
  register(input: RegisterInput): Promise<AuthSession>;
  /** Usuario de la sesión actual (cookie HttpOnly o token). */
  me(token?: string | null): Promise<User>;
  logout(): Promise<void>;
  /** Envía al correo las instrucciones para restablecer la contraseña. */
  requestPasswordReset(email: string): Promise<void>;
}
