import type { LoginInput, RegisterInput } from '@/domain/entities/User';
import type { AuthRepository } from '@/domain/repositories/AuthRepository';
import { isSalvadoranMobile, localDigits } from '@/domain/services/phone';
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
    if (!isSalvadoranMobile(input.telefono))
      errors.telefono = 'Ingresa tu celular con WhatsApp: 8 dígitos que empiezan con 6 o 7 (ej. 7000-0000).';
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

export class SendWhatsappCode {
  constructor(private readonly repo: AuthRepository) {}
  execute(telefono: string) {
    if (!isSalvadoranMobile(telefono))
      throw new ValidationError({ telefono: 'Ingresa un celular de El Salvador con WhatsApp (8 dígitos, empieza con 6 o 7).' });
    return this.repo.sendWhatsappCode(localDigits(telefono));
  }
}

export class VerifyWhatsappCode {
  constructor(private readonly repo: AuthRepository) {}
  execute(telefono: string, codigo: string) {
    const c = codigo.replace(/\D/g, '');
    if (c.length !== 6) throw new ValidationError({ codigo: 'El código tiene 6 dígitos.' });
    return this.repo.verifyWhatsappCode(localDigits(telefono), c);
  }
}

export class LogoutUser {
  constructor(private readonly repo: AuthRepository) {}
  execute() {
    return this.repo.logout();
  }
}
