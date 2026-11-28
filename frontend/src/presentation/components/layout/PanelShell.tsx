'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getInitials, ROLE_LABEL } from '@/domain/entities/User';
import { useAuth } from '@/presentation/context/AuthContext';
import { ROLE_UI, SETTINGS } from '@/presentation/roles/roleConfig';
import { cx } from '@/presentation/utils/format';
import { NavIcon } from '../ui/NavIcon';

interface Props {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  /** Ocultar la mini tarjeta de perfil (la vista ya muestra la grande). */
  hideProfileBox?: boolean;
  children: React.ReactNode;
}

/**
 * Plantilla común de las vistas con sesión: contenido a la izquierda y,
 * a la derecha, las cajas "Mi actividad" y "Configuración" (como en el diseño de Mi perfil),
 * con las opciones del rol del usuario.
 */
export function PanelShell({ title, description, actions, hideProfileBox, children }: Props) {
  const { user } = useAuth();
  const pathname = usePathname();
  if (!user) return null;
  const ui = ROLE_UI[user.rol];

  return (
    <div className="container section">
      <div className="panel-layout">
        <div className="panel-layout__main">
          <div className="section__head">
            <div>
              <h1 className="page-title">{title}</h1>
              {description && <p className="muted">{description}</p>}
            </div>
            {actions}
          </div>
          {children}
        </div>

        <aside className="profile__side">
          {!hideProfileBox && (
          <div className="side-box side-box--profile">
            <div className="avatar avatar--sm" aria-hidden>
              {getInitials(user.nombreCompleto)}
            </div>
            <div>
              <p className="profile__name">{user.nombreCompleto}</p>
              <p className="profile__role">{ROLE_LABEL[user.rol]}</p>
            </div>
          </div>
          )}

          <nav className="side-box" aria-label={ui.activityTitle}>
            <h2>{ui.activityTitle}</h2>
            <Link href="/perfil" className={cx('side-link', pathname === '/perfil' && 'is-active')}>
              Resumen
            </Link>
            {ui.activity.map((a) => (
              <Link key={a.href} href={a.href} className={cx('side-link', pathname === a.href && 'is-active')}>
                <NavIcon name={a.icon} size={15} /> {a.label}
              </Link>
            ))}
          </nav>

          <nav className="side-box" aria-label="Configuración">
            <h2>Configuración</h2>
            {SETTINGS.map((s) => (
              <Link key={s.href} href={s.href} className="side-link side-link--muted">
                {s.label}
              </Link>
            ))}
          </nav>
        </aside>
      </div>
    </div>
  );
}
