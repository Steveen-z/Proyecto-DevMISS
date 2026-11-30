'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ValidationError } from '@/application/use-cases/propertyUseCases';
import { AuthVisual } from '@/presentation/components/layout/AuthVisual';
import { IconMail, IconShield, IconStore, IconUser } from '@/presentation/components/ui/Icons';
import { PasswordInput } from '@/presentation/components/ui/PasswordInput';
import { useAuth } from '@/presentation/context/AuthContext';
import { errorMessage } from '@/presentation/utils/format';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function doLogin(credentials: { email: string; password: string }) {
    setErrors({});
    setFormError(null);
    setSubmitting(true);
    try {
      await login(credentials);
      const next = new URLSearchParams(window.location.search).get('next');
      // Cada rol entra a su panel; si venía de una página protegida, regresa a ella.
      router.push(next && next.startsWith('/') ? next : '/perfil');
    } catch (err) {
      if (err instanceof ValidationError) setErrors(err.fields);
      else setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-split">
        <AuthVisual
          title="Bienvenido a"
          subtitle="MB InmobiSV"
          tagline="Tu portal inmobiliario en El Salvador"
          text="Encuentra casas, lotes y terrenos en un solo lugar."
        />

        <div className="auth-split__form">
          <h1 className="auth-title">Iniciar sesión</h1>
          <p className="auth-subtitle">Ingresa a tu cuenta para continuar</p>

          {formError && <div className="alert alert--error">{formError}</div>}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void doLogin({ email, password });
            }}
            noValidate
            className="form-rows"
          >
            <label className="row-field">
              <span>Correo electrónico</span>
              <div>
                <div className="input-icon">
                  <IconMail size={17} className="input-icon__lead" />
                  <input type="email" autoComplete="email" placeholder="correo@inmobisv.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} />
                </div>
                {errors.email && <small className="field-error">{errors.email}</small>}
              </div>
            </label>

            <label className="row-field">
              <span>Contraseña</span>
              <div>
                <PasswordInput value={password} onChange={setPassword} placeholder="Tu contraseña" autoComplete="current-password" invalid={!!errors.password} />
                {errors.password && <small className="field-error">{errors.password}</small>}
              </div>
            </label>

            <p className="auth-link auth-link--right">
              <Link href="/recuperar">¿Olvidaste tu contraseña?</Link>
            </p>

            <button type="submit" className="btn btn--teal btn--block btn--lg" disabled={submitting}>
              {submitting ? 'Entrando…' : 'Entrar'}
            </button>
          </form>

          <p className="auth-link">
            ¿No tienes cuenta? <Link href="/registro">Regístrate</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
