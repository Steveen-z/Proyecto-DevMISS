'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ValidationError } from '@/application/use-cases/propertyUseCases';
import { AuthVisual } from '@/presentation/components/layout/AuthVisual';
import { PasswordInput } from '@/presentation/components/ui/PasswordInput';
import { useAuth } from '@/presentation/context/AuthContext';
import { errorMessage } from '@/presentation/utils/format';

const EMPTY = { nombreCompleto: '', email: '', telefono: '', password: '', confirmPassword: '' };
type Key = keyof typeof EMPTY;

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const setValue = (k: Key, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setFormError(null);
    setSubmitting(true);
    try {
      await register(form);
      router.push('/verificar-whatsapp');
    } catch (err) {
      if (err instanceof ValidationError) setErrors(err.fields);
      else setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const textFields: { k: Key; label: string; type: string; ph: string; ac: string }[] = [
    { k: 'nombreCompleto', label: 'Nombre completo', type: 'text', ph: 'Tu nombre', ac: 'name' },
    { k: 'email', label: 'Correo electrónico', type: 'email', ph: 'nombre@correo.com', ac: 'email' },
    { k: 'telefono', label: 'Celular con WhatsApp', type: 'tel', ph: '7000-0000', ac: 'tel-national' },
  ];

  return (
    <div className="auth-page">
      <div className="auth-split">
        <AuthVisual
          title="Únete a"
          subtitle="MB InmobiSV"
          text="Guarda propiedades, escribe a los vendedores y, cuando quieras, solicita ser vendedor para publicar las tuyas."
        />

        <div className="auth-split__form">
          <h1 className="auth-title">Crea tu cuenta</h1>
          <p className="auth-subtitle">Regístrate para guardar, comprar o publicar propiedades.</p>

          {formError && <div className="alert alert--error">{formError}</div>}

          <form onSubmit={onSubmit} noValidate className="form-rows form-rows--side">
            {textFields.map((f) => (
              <label key={f.k} className="row-field">
                <span>{f.label}</span>
                <div>
                  <input type={f.type} placeholder={f.ph} autoComplete={f.ac} value={form[f.k]} onChange={(e) => setValue(f.k, e.target.value)} aria-invalid={!!errors[f.k]} />
                  {errors[f.k] && <small className="field-error">{errors[f.k]}</small>}
                </div>
              </label>
            ))}
            <label className="row-field">
              <span>Contraseña</span>
              <div>
                <PasswordInput value={form.password} onChange={(v) => setValue('password', v)} placeholder="Crea una contraseña" autoComplete="new-password" invalid={!!errors.password} />
                {errors.password && <small className="field-error">{errors.password}</small>}
              </div>
            </label>
            <label className="row-field">
              <span>Confirmar contraseña</span>
              <div>
                <PasswordInput value={form.confirmPassword} onChange={(v) => setValue('confirmPassword', v)} placeholder="Repite tu contraseña" autoComplete="new-password" invalid={!!errors.confirmPassword} />
                {errors.confirmPassword && <small className="field-error">{errors.confirmPassword}</small>}
              </div>
            </label>

            <p className="small muted center">
              Tu cuenta se crea como <strong>Cliente</strong>. Para publicar, luego solicitas el rol de vendedor.
            </p>

            <button type="submit" className="btn btn--teal btn--center" disabled={submitting}>
              {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
            </button>
          </form>

          <p className="auth-link">
            ¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
