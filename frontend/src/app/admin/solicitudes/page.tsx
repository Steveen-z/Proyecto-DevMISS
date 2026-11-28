'use client';

import { REQUEST_STATUS_LABEL } from '@/domain/entities/Workflow';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { DecisionButtons } from '@/presentation/components/ui/DecisionButtons';
import { EmptyState, Loading } from '@/presentation/components/ui/Feedback';
import { StatusBadge } from '@/presentation/components/ui/StatusBadge';
import { useAsync } from '@/presentation/hooks/useAsync';
import { formatDate } from '@/presentation/utils/format';

export default function RoleRequestsPage() {
  return (
    <RequireRole roles={['ADMIN']}>
      <RoleRequests />
    </RequireRole>
  );
}

function RoleRequests() {
  const { data, loading, error, reload } = useAsync(() => useCases.admin.listRoleRequests());
  const pending = (data ?? []).filter((r) => r.estado === 'PENDIENTE');
  const done = (data ?? []).filter((r) => r.estado !== 'PENDIENTE');

  return (
    <PanelShell
      title="Solicitudes de vendedor"
      description="Clientes que piden el rol VENDEDOR. Al aprobar, su cuenta cambia de rol automáticamente."
    >
      {error && <div className="alert alert--error">{error}</div>}
      {loading ? (
        <Loading />
      ) : (
        <>
          {pending.length === 0 ? (
            <EmptyState title="No hay solicitudes pendientes" />
          ) : (
            <div className="list">
              {pending.map((r) => (
                <article key={r.id} className="item-card">
                  <header className="item-card__head">
                    <span className="item-card__title">{r.usuarioNombre}</span>
                    <StatusBadge value={r.estado} label={REQUEST_STATUS_LABEL[r.estado]} />
                  </header>
                  <p className="muted small">
                    {r.usuarioEmail} · Tel. {r.telefono} · {formatDate(r.creadoEn)}
                  </p>
                  <p>
                    <strong>Nombre comercial:</strong> {r.nombreComercial}
                  </p>
                  <div className="bubble bubble--other">{r.motivo}</div>
                  <DecisionButtons
                    approveLabel="Aprobar como vendedor"
                    reasonPlaceholder="Motivo para el cliente…"
                    onApprove={async () => {
                      await useCases.admin.resolveRoleRequest(r.id, 'APROBADA');
                      await reload();
                    }}
                    onReject={async (c) => {
                      await useCases.admin.resolveRoleRequest(r.id, 'RECHAZADA', c);
                      await reload();
                    }}
                  />
                </article>
              ))}
            </div>
          )}

          {done.length > 0 && (
            <>
              <h2 className="section__title section__title--sm mt">Historial</h2>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Usuario</th>
                      <th>Nombre comercial</th>
                      <th>Fecha</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {done.map((r) => (
                      <tr key={r.id}>
                        <td>{r.usuarioNombre}</td>
                        <td>{r.nombreComercial}</td>
                        <td>{formatDate(r.creadoEn)}</td>
                        <td>
                          <StatusBadge value={r.estado} label={REQUEST_STATUS_LABEL[r.estado]} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </PanelShell>
  );
}
