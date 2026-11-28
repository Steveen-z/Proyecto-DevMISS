'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ROLE_LABEL, type UserRole } from '@/domain/entities/User';
import { hasRole } from '@/domain/services/permissions';
import { useAuth } from '@/presentation/context/AuthContext';

interface Props {
  /** Roles que pueden ver la vista. Sin valor = cualquier usuario con sesión. */
  roles?: readonly UserRole[];
  children: React.ReactNode;
}

/**
 * Protege una vista según la sesión y el rol.
 *  - Sin sesión  -> redirige a /login y luego regresa.
 *  - Rol distinto -> muestra "Acceso restringido" con enlace a su panel.
 * El backend vuelve a validar el rol en cada petición (guards de NestJS).
 */
export function RequireRole({ roles, children }: Props) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  if (loading || !user) return <div className="page-loading">Cargando…</div>;

  if (roles && !hasRole(user, roles)) {
    return (
      <div className="container section">
        <div className="empty">
          <h3>Acceso restringido</h3>
          <p>
            Esta sección es para: {roles.map((r) => ROLE_LABEL[r]).join(', ')}. Tu rol actual es{' '}
            <strong>{ROLE_LABEL[user.rol]}</strong>.
          </p>
          <Link href="/perfil" className="btn btn--teal">
            Ir a mi panel
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
