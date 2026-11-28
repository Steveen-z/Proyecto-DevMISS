'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { getInitials, ROLE_LABEL, type User } from '@/domain/entities/User';
import { useAuth } from '@/presentation/context/AuthContext';
import { IconLogout, IconUser } from '../ui/Icons';

/** Menú de cuenta: quién eres, tu rol, ir a tu panel y cerrar sesión. */
export function UserMenu({ user }: { user: User }) {
  const { logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const firstName = user.nombreCompleto.split(' ')[0];

  return (
    <div className="user-menu" ref={ref}>
      <button
        type="button"
        className="user-menu__button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="user-menu__avatar" aria-hidden>
          {getInitials(user.nombreCompleto)}
        </span>
        <span className="user-menu__who">
          <span className="user-menu__name">{firstName}</span>
          <span className="user-menu__role">{ROLE_LABEL[user.rol]}</span>
        </span>
      </button>

      {open && (
        <div className="user-menu__panel" role="menu">
          <p className="user-menu__email">{user.email}</p>
          <Link href="/perfil" role="menuitem" className="user-menu__item" onClick={() => setOpen(false)}>
            <IconUser size={15} /> Mi panel
          </Link>
          <button
            type="button"
            role="menuitem"
            className="user-menu__item"
            onClick={async () => {
              setOpen(false);
              await logout();
              router.push('/');
            }}
          >
            <IconLogout size={15} /> Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
