'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AuthVisual } from '@/presentation/components/layout/AuthVisual';
import { WhatsAppVerify } from '@/presentation/components/whatsapp/WhatsAppVerify';
import { useAuth } from '@/presentation/context/AuthContext';

function nextPath(): string {
  const next = new URLSearchParams(window.location.search).get('next');
  return next && next.startsWith('/') ? next : '/perfil';
}

export default function VerifyWhatsAppPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace('/login?next=/verificar-whatsapp');
  }, [loading, user, router]);

  if (loading || !user) return <div className="page-loading">Cargando…</div>;

  return (
    <div className="auth-page">
      <div className="auth-split">
        <AuthVisual
          title="Un paso más en"
          subtitle="MB InmobiSV"
          tagline="Verifica tu WhatsApp"
          text="Así compradores y vendedores pueden escribirse directo por WhatsApp con un solo toque."
        />
        <div className="auth-split__form">
          <h1 className="auth-title">Verifica tu WhatsApp</h1>
          <p className="auth-subtitle">Te enviaremos un código para confirmar que tu número usa WhatsApp.</p>
          <WhatsAppVerify onVerified={() => router.push(nextPath())} />
          <p className="auth-link">
            <Link href="/perfil">Hacerlo después</Link>
          </p>
        </div>
      </div>
    </div>
  );
}