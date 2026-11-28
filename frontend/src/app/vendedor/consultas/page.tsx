'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ValidationError } from '@/application/use-cases/propertyUseCases';
import type { Inquiry } from '@/domain/entities/Workflow';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { EmptyState, Loading } from '@/presentation/components/ui/Feedback';
import { StatusBadge } from '@/presentation/components/ui/StatusBadge';
import { useAsync } from '@/presentation/hooks/useAsync';
import { cx, errorMessage, formatDateTime } from '@/presentation/utils/format';

export default function SellerInquiriesPage() {
  return (
    <RequireRole roles={['VENDEDOR']}>
      <SellerInquiries />
    </RequireRole>
  );
}

function SellerInquiries() {
  const { data, loading, error, reload } = useAsync(() => useCases.getReceivedInquiries.execute());
  const [onlyPending, setOnlyPending] = useState(true);
  const list = (data ?? []).filter((i) => !onlyPending || i.estado === 'PENDIENTE');

  return (
    <PanelShell title="Consultas de compradores" description="Responde a los clientes interesados en tus propiedades.">
      {error && <div className="alert alert--error">{error}</div>}
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={onlyPending} className={cx('tab', onlyPending && 'is-active')} onClick={() => setOnlyPending(true)}>
          Sin responder ({(data ?? []).filter((i) => i.estado === 'PENDIENTE').length})
        </button>
        <button role="tab" aria-selected={!onlyPending} className={cx('tab', !onlyPending && 'is-active')} onClick={() => setOnlyPending(false)}>
          Todas ({data?.length ?? 0})
        </button>
      </div>

      {loading ? (
        <Loading />
      ) : list.length === 0 ? (
        <EmptyState title={onlyPending ? '¡Estás al día!' : 'Todavía no recibes consultas'} text="Las preguntas de los compradores aparecerán aquí." />
      ) : (
        <div className="list">
          {list.map((i) => (
            <InquiryItem key={i.id} inquiry={i} onReplied={reload} />
          ))}
        </div>
      )}
    </PanelShell>
  );
}

function InquiryItem({ inquiry: i, onReplied }: { inquiry: Inquiry; onReplied: () => void }) {
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSending(true);
    try {
      await useCases.replyInquiry.execute(i.id, text);
      onReplied();
    } catch (ex) {
      setErr(ex instanceof ValidationError ? Object.values(ex.fields)[0] : errorMessage(ex));
    } finally {
      setSending(false);
    }
  }

  return (
    <article className="item-card">
      <header className="item-card__head">
        <Link href={`/propiedades/${i.propiedadId}`} className="item-card__title">
          {i.propiedadTitulo}
        </Link>
        <StatusBadge value={i.estado} label={i.estado === 'RESPONDIDA' ? 'Respondida' : 'Sin responder'} />
      </header>
      <p className="muted small">
        {i.clienteNombre}
        {i.clienteEmail ? ` · ${i.clienteEmail}` : ''} · {formatDateTime(i.creadoEn)}
      </p>
      <div className="bubble bubble--other">{i.mensaje}</div>
      {i.respuesta ? (
        <div className="bubble bubble--me">
          <strong>Tu respuesta:</strong> {i.respuesta}
        </div>
      ) : (
        <form onSubmit={send} className="reply-form">
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe tu respuesta para el comprador…" aria-invalid={!!err} />
          <button className="btn btn--teal" disabled={sending}>
            {sending ? 'Enviando…' : 'Responder'}
          </button>
          {err && <small className="field-error">{err}</small>}
        </form>
      )}
    </article>
  );
}
