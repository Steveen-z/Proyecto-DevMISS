'use client';

import { useState } from 'react';
import { ValidationError } from '@/application/use-cases/propertyUseCases';
import { formatPhone, localDigits } from '@/domain/services/phone';
import { useCases } from '@/infrastructure/di/container';
import { useAuth } from '@/presentation/context/AuthContext';
import { errorMessage } from '@/presentation/utils/format';
import { IconWhatsapp } from '../ui/Icons';

interface Props {
  onVerified?: () => void;
}

export function WhatsAppVerify({ onVerified }: Props) {
  const { user, refresh } = useAuth();
  const [telefono, setTelefono] = useState(user?.telefono ?? '');
  const [step, setStep] = useState<'numero' | 'codigo'>('numero');
  const [codigo, setCodigo] = useState('');
  const [codigoPrueba, setCodigoPrueba] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof ValidationError ? Object.values(e.fields)[0] : errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const sendCode = () =>
    run(async () => {
      const r = await useCases.sendWhatsappCode.execute(telefono);
      setCodigoPrueba(r.codigoPrueba ?? null);
      setCodigo('');
      setStep('codigo');
    });

  const verify = () =>
    run(async () => {
      await useCases.verifyWhatsappCode.execute(telefono, codigo);
      await refresh();
      onVerified?.();
    });

  if (user?.whatsappVerificado) {
    return (
      <div className="wa-verified">
        <IconWhatsapp size={20} />
        <span>
          WhatsApp verificado: <strong>{formatPhone(user.telefono ?? '')}</strong>
        </span>
      </div>
    );
  }

  return (
    <div className="wa-verify">
      {error && <div className="alert alert--error">{error}</div>}

      {step === 'numero' ? (
        <form className="form-rows" onSubmit={(e) => { e.preventDefault(); void sendCode(); }}>
          <label className="row-field">
            <span>Tu número de WhatsApp</span>
            <div className="wa-phone">
              <span className="wa-phone__prefix">+503</span>
              <input
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="7000-0000"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
              />
            </div>
          </label>
          <button type="submit" className="btn btn--whatsapp btn--block" disabled={busy}>
            <IconWhatsapp size={18} /> {busy ? 'Enviando…' : 'Enviarme el código por WhatsApp'}
          </button>
        </form>
      ) : (
        <form className="form-rows" onSubmit={(e) => { e.preventDefault(); void verify(); }}>
          <p className="muted small">
            Enviamos un código de 6 dígitos al WhatsApp <strong>{formatPhone(localDigits(telefono))}</strong>. Vence en 10 minutos.
          </p>
          {codigoPrueba && (
            <div className="alert alert--info">
              Modo de prueba: tu código es <strong>{codigoPrueba}</strong>
            </div>
          )}
          <label className="row-field">
            <span>Código de verificación</span>
            <div>
              <input
                className="wa-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          </label>
          <button type="submit" className="btn btn--whatsapp btn--block" disabled={busy || codigo.length !== 6}>
            {busy ? 'Verificando…' : 'Verificar'}
          </button>
          <div className="wa-verify__links">
            <button type="button" className="btn btn--link btn--sm" disabled={busy} onClick={() => void sendCode()}>
              Reenviar código
            </button>
            <button type="button" className="btn btn--link btn--sm" onClick={() => setStep('numero')}>
              Cambiar número
            </button>
          </div>
        </form>
      )}
    </div>
  );
}