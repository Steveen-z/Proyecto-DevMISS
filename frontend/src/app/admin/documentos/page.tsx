'use client';

import Link from 'next/link';
import { DOCUMENT_STATUS_LABEL } from '@/domain/entities/Workflow';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { DecisionButtons } from '@/presentation/components/ui/DecisionButtons';
import { EmptyState, Loading } from '@/presentation/components/ui/Feedback';
import { IconFile } from '@/presentation/components/ui/Icons';
import { StatusBadge } from '@/presentation/components/ui/StatusBadge';
import { useAsync } from '@/presentation/hooks/useAsync';
import { formatDate } from '@/presentation/utils/format';

export default function DocumentsPage() {
  return (
    <RequireRole roles={['ADMIN']}>
      <Documents />
    </RequireRole>
  );
}

function Documents() {
  const { data, loading, error, reload } = useAsync(() => useCases.admin.listDocuments());

  return (
    <PanelShell title="Documentos legales" description="Verifica las escrituras y solvencias que adjuntan los vendedores.">
      {error && <div className="alert alert--error">{error}</div>}
      {loading ? (
        <Loading />
      ) : !data?.length ? (
        <EmptyState title="No hay documentos" />
      ) : (
        <div className="list">
          {data.map((d) => (
            <article key={d.id} className="item-card">
              <header className="item-card__head">
                <span className="item-card__title">
                  <IconFile size={16} /> {d.tipo}
                </span>
                <StatusBadge value={d.estado} label={DOCUMENT_STATUS_LABEL[d.estado]} />
              </header>
              <p className="muted small">
                <Link href={`/propiedades/${d.propiedadId}`}>{d.propiedadTitulo}</Link> · {d.vendedorNombre ?? '—'} · Subido el{' '}
                {formatDate(d.subidoEn)}
              </p>
              <a className="btn btn--link btn--sm" href={useCases.admin.documentFileUrl(d.id)} target="_blank" rel="noopener noreferrer">
                Abrir {d.nombreArchivo}
              </a>
              {d.comentario && <p className="small muted">Comentario: {d.comentario}</p>}
              {d.estado === 'PENDIENTE' && (
                <DecisionButtons
                  approveLabel="Documento válido"
                  rejectLabel="Rechazar"
                  reasonPlaceholder="¿Qué debe corregir el vendedor?"
                  onApprove={async () => {
                    await useCases.admin.reviewDocument(d.id, 'APROBADO');
                    await reload();
                  }}
                  onReject={async (c) => {
                    await useCases.admin.reviewDocument(d.id, 'RECHAZADO', c);
                    await reload();
                  }}
                />
              )}
            </article>
          ))}
        </div>
      )}
    </PanelShell>
  );
}
