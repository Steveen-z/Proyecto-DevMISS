'use client';

import Link from 'next/link';
import type { Property } from '@/domain/entities/Property';
import type { User } from '@/domain/entities/User';
import { formatPhone, whatsAppLink } from '@/domain/services/phone';
import { formatPriceUSD } from '@/presentation/utils/format';
import { IconWhatsapp } from '../ui/Icons';

interface Props {
  property: Property;
  user: User | null;
}

/** Sólo se activa cuando el número del vendedor Y el del usuario están verificados. */
export function WhatsAppButton({ property: p, user }: Props) {
  if (!p.vendedorWhatsapp || !p.vendedorTelefono) return null;

  if (!user) {
    return (
      <Link href={`/login?next=/propiedades/${p.id}`} className="btn btn--whatsapp btn--block">
        <IconWhatsapp size={18} /> Inicia sesión para escribir por WhatsApp
      </Link>
    );
  }

  if (!user.whatsappVerificado || !user.telefono) {
    return (
      <Link href={`/verificar-whatsapp?next=/propiedades/${p.id}`} className="btn btn--whatsapp-outline btn--block">
        <IconWhatsapp size={18} /> Verifica tu WhatsApp para escribir al vendedor
      </Link>
    );
  }

  const mensaje =
    `Hola${p.vendedorNombre ? ` ${p.vendedorNombre.split(' ')[0]}` : ''}, vi tu propiedad "${p.titulo}" ` +
    `(código ${p.codigo}, ${formatPriceUSD(p.precio)}) en MB InmobiSV y me interesa. ` +
    `Soy ${user.nombreCompleto}.`;

  return (
    <a
      href={whatsAppLink(p.vendedorTelefono, mensaje)}
      target="_blank"
      rel="noopener noreferrer"
      className="btn btn--whatsapp btn--block"
    >
      <IconWhatsapp size={18} /> Escribir por WhatsApp
    </a>
  );
}