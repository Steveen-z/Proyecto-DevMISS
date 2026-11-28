'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ValidationError } from '@/application/use-cases/propertyUseCases';
import { useCases } from '@/infrastructure/di/container';
import { AuthVisual } from '@/presentation/components/layout/AuthVisual';
import { IconMail } from '@/presentation/components/ui/Icons';
import { errorMessage } from '@/presentation/utils/format';

export default function RecoverPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      await useCases.requestPasswordReset.execute(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof ValidationError ? Object.values(err.fields)[0] : errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-split">
        <AuthVisual title="Recupera tu acceso a" subtitle="MB InmobiSV" tagline="Te ayudamos a volver a tu cuenta" />
        <div className="auth-split__form">
          <h1 className="auth-title">¿Olvidaste tu contraseña?</h1>
          <p className="auth-subtitle">Escribe el correo de tu cuenta y te enviaremos un enlace para crear una nueva.</p>

          {sent ? (
            <div className="alert alert--info">
              Si <strong>{email}</strong> está registrado, recibirás un correo con las instrucciones en unos minutos. Revisa también la carpeta de spam.
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="form-rows">
              <label className="row-field">
                <span>Correo electrónico</span>
                <div>
                  <div className="input-icon">
                    <IconMail size={17} className="input-icon__lead" />
                    <input type="email" autoComplete="email" placeholder="correo@inmobisv.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} />
                  </div>
                  {error && <small className="field-error">{error}</small>}
                </div>
              </label>
              <button type="submit" className="btn btn--teal btn--block" disabled={sending}>
                {sending ? 'Enviando…' : 'Enviar enlace'}
              </button>
            </form>
          )}

          <p className="auth-link">
            ¿Ya la recordaste? <Link href="/login">Inicia sesión</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
