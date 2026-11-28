'use client';

import { useState } from 'react';
import { ValidationError } from '@/application/use-cases/propertyUseCases';
import { errorMessage } from '@/presentation/utils/format';
import { IconCheck, IconX } from './Icons';

interface Props {
  approveLabel?: string;
  rejectLabel?: string;
  reasonPlaceholder?: string;
  onApprove: () => Promise<void>;
  onReject: (reason: string) => Promise<void>;
}

/** Botones Aprobar / Rechazar; el rechazo pide un motivo para el usuario afectado. */
export function DecisionButtons({
  approveLabel = 'Aprobar',
  rejectLabel = 'Rechazar',
  reasonPlaceholder = 'Motivo del rechazo…',
  onApprove,
  onReject,
}: Props) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  if (rejecting) {
    return (
      <div className="decision decision--reject">
        <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={reasonPlaceholder} autoFocus />
        <div className="decision__row">
          <button className="btn btn--danger btn--sm" disabled={busy} onClick={() => run(() => onReject(reason))}>
            Confirmar rechazo
          </button>
          <button className="btn btn--link btn--sm" onClick={() => setRejecting(false)}>
            Cancelar
          </button>
        </div>
        {error && <small className="field-error">{error}</small>}
      </div>
    );
  }

  return (
    <div className="decision">
      <div className="decision__row">
        <button className="btn btn--teal btn--sm" disabled={busy} onClick={() => run(onApprove)}>
          <IconCheck size={14} /> {approveLabel}
        </button>
        <button className="btn btn--outline-danger btn--sm" disabled={busy} onClick={() => setRejecting(true)}>
          <IconX size={14} /> {rejectLabel}
        </button>
      </div>
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}
