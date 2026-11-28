'use client';

import { useState } from 'react';
import { ValidationError } from '@/application/use-cases/propertyUseCases';
import { REQUEST_STATUS_LABEL } from '@/domain/entities/Workflow';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { Loading } from '@/presentation/components/ui/Feedback';
import { StatusBadge } from '@/presentation/components/ui/StatusBadge';
import { useAuth } from '@/presentation/context/AuthContext';
import { useAsync } from '@/presentation/hooks/useAsync';
import { errorMessage, formatDate } from '@/presentation/utils/format';

export default function BecomeSellerPage() {
  return (
    <RequireRole roles={['CLIENTE']}>
      <BecomeSeller />
    </RequireRole>
  );
}

function BecomeSeller() {
  const { user, refresh } = useAuth();
  const { data, loading, reload } = useAsync(() => useCases.getMyRoleRequests.execute());
  const [form, setForm] = useState({ nombreComercial: user?.nombreCompleto ?? '', telefono: user?.telefono ?? '', motivo: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const pending = data?.find((r) => r.estado === 'PENDIENTE');
  const last = data?.[0];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setFormError(null);
    setSending(true);
    try {
      await useCases.requestSellerRole.execute(form);
      await reload();
    } catch (err) {
      if (err instanceof ValidationError) setErrors(err.fields);
      else setFormError(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <PanelShell title="Quiero vender" description="Solicita el rol de vendedor para publicar tus propiedades.">
      <ol className="steps">
        <li className="is-done">
          <strong>1. Crea tu cuenta</strong>
          <span>Ya eres cliente de InmobiSV.</span>
        </li>
        <li className={pending || last?.estado === 'APROBADA' ? 'is-done' : 'is-current'}>
          <strong>2. Envía tu solicitud</strong>
          <span>Cuéntanos qué propiedades quieres vender.</span>
        </li>
        <li className={last?.estado === 'APROBADA' ? 'is-done' : pending ? 'is-current' : ''}>
          <strong>3. Revisión del administrador</strong>
          <span>Al aprobarla, tu cuenta pasa a ser de vendedor.</span>
        </li>
      </ol>

      {loading ? (
        <Loading />
      ) : pending ? (
        <div className="panel">
          <h2 className="box-title">Tu solicitud está en revisión</h2>
          <p className="muted">Enviada el {formatDate(pending.creadoEn)} como “{pending.nombreComercial}”.</p>
          <StatusBadge value={pending.estado} label={REQUEST_STATUS_LABEL[pending.estado]} />
          <p className="small mt">
            Cuando el administrador la apruebe, vuelve a iniciar sesión o presiona el botón para actualizar tu rol.
          </p>
          <button className="btn btn--purple" onClick={() => refresh()}>
            Actualizar mi rol
          </button>
        </div>
      ) : (
        <div className="panel">
          {last?.estado === 'RECHAZADA' && (
            <div className="alert alert--error">
              Tu solicitud anterior fue rechazada{last.comentario ? `: ${last.comentario}` : '.'} Puedes enviar una nueva.
            </div>
          )}
          {formError && <div className="alert alert--error">{formError}</div>}
          <form onSubmit={submit} noValidate className="form-grid form-grid--tight">
            <label className="field">
              <span>Nombre o nombre comercial</span>
              <input value={form.nombreComercial} onChange={(e) => setForm({ ...form, nombreComercial: e.target.value })} aria-invalid={!!errors.nombreComercial} />
              {errors.nombreComercial && <small className="field-error">{errors.nombreComercial}</small>}
            </label>
            <label className="field">
              <span>Teléfono de contacto</span>
              <input value={form.telefono} placeholder="0000-0000" onChange={(e) => setForm({ ...form, telefono: e.target.value })} aria-invalid={!!errors.telefono} />
              {errors.telefono && <small className="field-error">{errors.telefono}</small>}
            </label>
            <label className="field field--full">
              <span>¿Qué propiedades quieres vender?</span>
              <textarea rows={4} value={form.motivo} placeholder="Ej. Tengo dos lotes en San Miguel y una casa en Usulután…" onChange={(e) => setForm({ ...form, motivo: e.target.value })} aria-invalid={!!errors.motivo} />
              {errors.motivo && <small className="field-error">{errors.motivo}</small>}
            </label>
            <div className="field--full">
              <button className="btn btn--teal" disabled={sending}>
                {sending ? 'Enviando…' : 'Enviar solicitud'}
              </button>
            </div>
          </form>
        </div>
      )}
    </PanelShell>
  );
}
