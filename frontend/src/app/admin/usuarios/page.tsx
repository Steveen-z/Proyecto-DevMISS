'use client';

import { useState } from 'react';
import { ROLE_LABEL, USER_ROLES, type UserRole } from '@/domain/entities/User';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { Loading, StatCard } from '@/presentation/components/ui/Feedback';
import { StatusBadge } from '@/presentation/components/ui/StatusBadge';
import { useAuth } from '@/presentation/context/AuthContext';
import { useAsync } from '@/presentation/hooks/useAsync';
import { errorMessage, formatDate } from '@/presentation/utils/format';

export default function UsersPage() {
  return (
    <RequireRole roles={['ADMIN']}>
      <Users />
    </RequireRole>
  );
}

function Users() {
  const { user: me } = useAuth();
  const { data, loading, error, reload } = useAsync(() => useCases.admin.listUsers());
  const [role, setRole] = useState<UserRole | ''>('');
  const [q, setQ] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const all = data ?? [];
  const list = all.filter(
    (u) =>
      (!role || u.rol === role) &&
      (!q || `${u.nombreCompleto} ${u.email}`.toLowerCase().includes(q.toLowerCase())),
  );

  async function toggle(id: string, suspended: boolean) {
    setActionError(null);
    try {
      await useCases.admin.setUserStatus(id, suspended ? 'ACTIVO' : 'SUSPENDIDO');
      await reload();
    } catch (e) {
      setActionError(errorMessage(e));
    }
  }

  return (
    <PanelShell title="Usuarios" description="Consulta las cuentas y suspende o reactiva el acceso.">
      {(error || actionError) && <div className="alert alert--error">{error ?? actionError}</div>}
      {loading ? (
        <Loading />
      ) : (
        <>
          <div className="stats">
            {USER_ROLES.map((r) => (
              <StatCard key={r} value={all.filter((u) => u.rol === r).length} label={`${ROLE_LABEL[r]}s`} />
            ))}
            <StatCard value={all.filter((u) => u.estado === 'SUSPENDIDO').length} label="Suspendidos" />
          </div>

          <div className="toolbar">
            <input className="input" placeholder="Buscar por nombre o correo" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="input" value={role} onChange={(e) => setRole(e.target.value as UserRole | '')}>
              <option value="">Todos los roles</option>
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select> 
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Registro</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.map((u) => {
                  const suspended = u.estado === 'SUSPENDIDO';
                  return (
                    <tr key={u.id}>
                      <td>{u.nombreCompleto}</td>
                      <td className="muted">{u.email}</td>
                      <td>
                        <StatusBadge value={u.rol} label={ROLE_LABEL[u.rol]} />
                      </td>
                      <td>
                        <StatusBadge value={u.estado ?? 'ACTIVO'} label={suspended ? 'Suspendido' : 'Activo'} />
                      </td>
                      <td className="muted">{formatDate(u.creadoEn)}</td>
                      <td>
                        {u.id !== me?.id && (
                          <button className={suspended ? 'btn btn--teal btn--sm' : 'btn btn--outline-danger btn--sm'} onClick={() => toggle(u.id, suspended)}>
                            {suspended ? 'Reactivar' : 'Suspender'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </PanelShell>
  );
}
