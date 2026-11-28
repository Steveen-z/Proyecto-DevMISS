'use client';

import Link from 'next/link';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { EmptyState, Loading } from '@/presentation/components/ui/Feedback';
import { StatusBadge } from '@/presentation/components/ui/StatusBadge';
import { useAsync } from '@/presentation/hooks/useAsync';
import { formatDate } from '@/presentation/utils/format';

export default function ClientInquiriesPage() {
  return (
    <RequireRole roles={['CLIENTE']}>
      <ClientInquiries />
    </RequireRole>
  );
}

function ClientInquiries() {
  const { data, loading, error } = useAsync(() => useCases.getMyInquiries.execute());

  return (
    <PanelShell title="Consultas y mensajes" description="Las preguntas que enviaste a los vendedores y sus respuestas.">
      {error && <div className="alert alert--error">{error}</div>}
      {loading ? (
        <Loading />
      ) : !data?.length ? (
        <EmptyState
          title="No has enviado consultas"
          text="Abre una propiedad y usa el botón “Contactar” para escribirle al vendedor."
          action={{ href: '/', label: 'Ver propiedades' }}
        />
      ) : (
        <div className="list">
          {data.map((i) => (
            <article key={i.id} className="item-card">
              <header className="item-card__head">
                <Link href={`/propiedades/${i.propiedadId}`} className="item-card__title">
                  {i.propiedadTitulo}
                </Link>
                <StatusBadge value={i.estado} label={i.estado === 'RESPONDIDA' ? 'Respondida' : 'Esperando respuesta'} />
              </header>
              <p className="muted small">Enviada el {formatDate(i.creadoEn)}</p>
              <div className="bubble bubble--me">{i.mensaje}</div>
              {i.respuesta && (
                <div className="bubble bubble--other">
                  <strong>Vendedor:</strong> {i.respuesta}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </PanelShell>
  );
}
