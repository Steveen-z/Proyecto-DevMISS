'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/presentation/context/AuthContext';
import { ROLE_UI } from '@/presentation/roles/roleConfig';
import { cx } from '@/presentation/utils/format';
import { IconMenu, IconPlus, IconUser, IconX } from '../ui/Icons';
import { NavIcon } from '../ui/NavIcon';
import { Logo } from './Logo';
import { NotificationBell } from './NotificationBell';
import { UserMenu } from './UserMenu';

const PUBLIC_NAV = [
  { href: '/', label: 'Inicio' },
  { href: '/comprar', label: 'Comprar' },
  { href: '/vender', label: 'Vender', sellOnly: true },
  { href: '/lotes-y-terrenos', label: 'Lotes y Terrenos' },
  { href: '/guias', label: 'Guías' },
];

export function Header() {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const ui = user ? ROLE_UI[user.rol] : null;
  // "Vender" sólo para quien todavía no vende (visitantes y clientes).
  const nav = PUBLIC_NAV.filter((i) => !i.sellOnly || !ui || ui.showSellNav);
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <header className="header">
      <div className="header__inner">
        <Link href="/" className="header__brand" aria-label="MB InmobiSV, ir al inicio">
          <Logo />
          <span className="header__name">InmobiSV</span>
        </Link>

        <button
          type="button"
          className="header__toggle"
          aria-expanded={open}
          aria-controls="menu-principal"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <IconX size={22} /> : <IconMenu size={22} />}
        </button>

        <div id="menu-principal" className={cx('header__menu', open && 'is-open')}>
          <nav className="header__links" aria-label="Principal">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className={cx('nav-link', isActive(item.href) && 'is-active')}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="header__actions">
            {loading ? null : user && ui ? (
              <>
                {ui.headerCta && (
                  <Link href={ui.headerCta.href} className="btn btn--teal btn--sm">
                    <NavIcon name={ui.headerCta.icon} size={14} /> {ui.headerCta.label}
                  </Link>
                )}
                <NotificationBell />
                <UserMenu user={user} />
              </>
            ) : (
              <>
                <Link href="/login" className="btn btn--dark btn--sm">
                  <IconUser size={14} /> Iniciar sesión
                </Link>
                <Link href="/registro" className="btn btn--teal btn--sm">
                  <IconPlus size={14} /> Registrarse
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
