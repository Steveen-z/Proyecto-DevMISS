'use client';

import { useState } from 'react';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { EmptyState, Loading } from '@/presentation/components/ui/Feedback';
import { useAsync } from '@/presentation/hooks/useAsync';
import { formatDateTime } from '@/presentation/utils/format';

export default function AuditPage() {
  return (
    <RequireRole roles={['ADMIN']}>
      <Audit />
    </RequireRole>
  );
}

const pretty = (accion: string) => accion.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

function Audit() {
  const { data, loading, error } = useAsync(() => useCases.admin.listAudit());
  const [q, setQ] = useState('');
  const list = (data ?? []).filter((a) =>
    !q ? true : `${a.usuario} ${a.accion} ${a.detalle ?? ''}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <PanelShell title="Auditoría" description="Historial de acciones importantes realizadas en el sistema.">
      {error && <div className="alert alert--error">{error}</div>}
      <div className="toolbar">
        <input className="input" placeholder="Buscar por usuario, acción o detalle" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {loading ? (
        <Loading />
      ) : list.length === 0 ? (
        <EmptyState title="Sin registros" />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Usuario</th>
                <th>Acción</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id}>
                  <td className="muted nowrap">{formatDateTime(a.fecha)}</td>
                  <td>{a.usuario}</td>
                  <td>
                    <strong>{pretty(a.accion)}</strong>
                  </td>
                  <td className="muted">{a.detalle ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PanelShell>
  );
}
