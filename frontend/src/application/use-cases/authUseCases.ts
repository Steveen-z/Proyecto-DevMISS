import type { LoginInput, RegisterInput } from '@/domain/entities/User';
import type { AuthRepository } from '@/domain/repositories/AuthRepository';
import { ValidationError } from './propertyUseCases';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class LoginUser {
  constructor(private readonly repo: AuthRepository) {}

  execute(input: LoginInput) {
    const errors: Record<string, string> = {};
    if (!EMAIL_RE.test(input.email.trim())) errors.email = 'Ingresa un correo válido.';
    if (!input.password) errors.password = 'Ingresa tu contraseña.';
    if (Object.keys(errors).length) throw new ValidationError(errors);
    return this.repo.login({ email: input.email.trim().toLowerCase(), password: input.password });
  }
}

export class RegisterUser {
  constructor(private readonly repo: AuthRepository) {}

  execute(input: RegisterInput & { confirmPassword: string }) {
    const errors: Record<string, string> = {};
    if (input.nombreCompleto.trim().length < 3) errors.nombreCompleto = 'Ingresa tu nombre completo.';
    if (!EMAIL_RE.test(input.email.trim())) errors.email = 'Ingresa un correo válido.';
    if (!/^\d{4}-?\d{4}$/.test(input.telefono.trim()))
      errors.telefono = 'El teléfono debe tener 8 dígitos (ej. 7000-0000).';
    if (input.password.length < 8) errors.password = 'La contraseña debe tener al menos 8 caracteres.';
    if (input.password !== input.confirmPassword) errors.confirmPassword = 'Las contraseñas no coinciden.';
    if (Object.keys(errors).length) throw new ValidationError(errors);

    return this.repo.register({
      nombreCompleto: input.nombreCompleto.trim(),
      email: input.email.trim().toLowerCase(),
      telefono: input.telefono.trim(),
      password: input.password,
    });
  }
}

export class GetCurrentUser {
  constructor(private readonly repo: AuthRepository) {}
  execute(token?: string | null) {
    return this.repo.me(token);
  }
}

export class RequestPasswordReset {
  constructor(private readonly repo: AuthRepository) {}
  execute(email: string) {
    if (!EMAIL_RE.test(email.trim())) throw new ValidationError({ email: 'Ingresa un correo válido.' });
    return this.repo.requestPasswordReset(email.trim().toLowerCase());
  }
}

export class LogoutUser {
  constructor(private readonly repo: AuthRepository) {}
  execute() {
    return this.repo.logout();
  }
}
