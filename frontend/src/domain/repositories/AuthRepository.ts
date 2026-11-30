import type { AuthSession, LoginInput, RegisterInput, User } from '../entities/User';

export interface AuthRepository {
  login(input: LoginInput): Promise<AuthSession>;
  register(input: RegisterInput): Promise<AuthSession>;
  /** Usuario de la sesión actual (cookie HttpOnly o token). */
  me(token?: string | null): Promise<User>;
  logout(): Promise<void>;
  /** Envía al correo las instrucciones para restablecer la contraseña. */
  requestPasswordReset(email: string): Promise<void>;
  /** Envía un código de 6 dígitos al WhatsApp del número. En modo de prueba devuelve el código. */
  sendWhatsappCode(telefono: string): Promise<{ enviadoA: string; codigoPrueba?: string }>;
  /** Confirma el código; devuelve el usuario ya marcado con whatsappVerificado = true. */
  verifyWhatsappCode(telefono: string, codigo: string): Promise<User>;
}
