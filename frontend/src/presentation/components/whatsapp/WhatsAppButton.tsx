'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Property } from '@/domain/entities/Property';
import type { User } from '@/domain/entities/User';
import { useCases } from '@/infrastructure/di/container';
import { errorMessage } from '@/presentation/utils/format';
import { IconWhatsapp } from '../ui/Icons';

interface Props {
  property: Property;
  user: User | null;
}

/**
 * Botón para escribir al vendedor por WhatsApp. El número no viaja en el detalle de la
 * publicación: al hacer clic se pide el enlace wa.me al backend (requiere sesión).
 */
export function WhatsAppButton({ property: p, user }: Props) {
  const [opening, setOpening] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!p.vendedorWhatsapp) return null;

  if (!user) {
    return (
      <Link href={`/login?next=/propiedades/${p.id}`} className="btn btn--whatsapp btn--block">
        <IconWhatsapp size={18} /> Inicia sesión para escribir por WhatsApp
      </Link>
    );
  }

  async function abrir() {
    setErr(null);
    setOpening(true);
    // La pestaña se abre en el clic (antes del await) para que el navegador no la bloquee como ventana emergente.
    const tab = window.open('', '_blank');
    try {
      const url = await useCases.getWhatsAppLink.execute(p.id);
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      } else {
        window.location.href = url;
      }
    } catch (ex) {
      tab?.close();
      setErr(errorMessage(ex));
    } finally {
      setOpening(false);
    }
  }

  return (
    <>
      <button type="button" className="btn btn--whatsapp btn--block" onClick={abrir} disabled={opening}>
        <IconWhatsapp size={18} /> {opening ? 'Abriendo WhatsApp…' : 'Escribir por WhatsApp'}
      </button>
      {err && <div className="alert alert--error mt">{err}</div>}
    </>
  );
}
