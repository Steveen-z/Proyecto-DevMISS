'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { getInitials, ROLE_LABEL, type User } from '@/domain/entities/User';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { Loading, StatCard } from '@/presentation/components/ui/Feedback';
import { useAuth } from '@/presentation/context/AuthContext';
import { useAsync } from '@/presentation/hooks/useAsync';
import { useFavorites } from '@/presentation/hooks/useFavorites';
import { ROLE_UI } from '@/presentation/roles/roleConfig';

export default function ProfilePage() {
  return (
    <RequireRole>
      <Suspense fallback={<div className="page-loading">Cargando…</div>}>
        <Profile />
      </Suspense>
    </RequireRole>
  );
}

function Profile() {
  const { user } = useAuth();
  const seccion = useSearchParams().get('seccion');
  if (!user) return null;
  const ui = ROLE_UI[user.rol];

  return (
    <PanelShell title={ui.panelTitle} hideProfileBox>
      <section className="panel profile__card">
        <div className="avatar" aria-hidden>
          {getInitials(user.nombreCompleto)}
        </div>
        <p className="profile__name">{user.nombreCompleto}</p>
        <p className="profile__role">{ui.tagline}</p>
        <p className="profile__email">{user.email}</p>
      </section>

      {seccion === 'datos' ? (
        <PersonalData user={user} />
      ) : seccion === 'seguridad' ? (
        <Security />
      ) : (
        <>
          <h2 className="section__title section__title--sm mt">Resumen</h2>
          {user.rol === 'CLIENTE' && <ClientSummary />}
          {user.rol === 'VENDEDOR' && <SellerSummary />}
          {user.rol === 'ADMIN' && <AdminSummary />}

        </>
      )}
    </PanelShell>
  );
}

function ClientSummary() {
  const fav = useFavorites();
  const { data, loading } = useAsync(() => useCases.getMyInquiries.execute());
  if (loading) return <Loading />;
  const respondidas = data?.filter((i) => i.estado === 'RESPONDIDA').length ?? 0;
  return (
    <div className="stats">
      <StatCard value={fav.ids.length} label="Propiedades guardadas" href="/cliente/guardadas" />
      <StatCard value={data?.length ?? 0} label="Consultas enviadas" href="/cliente/consultas" />
      <StatCard value={respondidas} label="Respuestas recibidas" href="/cliente/consultas" />
    </div>
  );
}

function SellerSummary() {
  const fav = useFavorites();
  const props = useAsync(() => useCases.getMyProperties.execute());
  const inq = useAsync(() => useCases.getReceivedInquiries.execute());
  if (props.loading || inq.loading) return <Loading />;
  const list = props.data ?? [];
  return (
    <div className="stats">
      <StatCard value={list.filter((p) => p.moderacion === 'APROBADA').length} label="Publicadas" href="/vendedor/publicaciones" />
      <StatCard value={list.filter((p) => p.moderacion === 'PENDIENTE').length} label="En revisión" href="/vendedor/publicaciones" />
      <StatCard value={list.filter((p) => p.moderacion === 'RECHAZADA').length} label="Rechazadas" href="/vendedor/publicaciones" />
      <StatCard value={inq.data?.filter((i) => i.estado === 'PENDIENTE').length ?? 0} label="Consultas sin responder" href="/vendedor/consultas" />
      <StatCard value={fav.ids.length} label="Propiedades guardadas" href="/cliente/guardadas" />
    </div>
  );
}

function AdminSummary() {
  const { data, loading, error } = useAsync(async () => {
    const [pubs, reqs, docs, users] = await Promise.all([
      useCases.admin.listPublications('PENDIENTE'),
      useCases.admin.listRoleRequests(),
      useCases.admin.listDocuments(),
      useCases.admin.listUsers(),
    ]);
    return {
      pubs: pubs.length,
      reqs: reqs.filter((r) => r.estado === 'PENDIENTE').length,
      docs: docs.filter((d) => d.estado === 'PENDIENTE').length,
      users: users.length,
    };
  });
  if (loading) return <Loading />;
  if (error) return <div className="alert alert--error">{error}</div>;
  return (
    <div className="stats">
      <StatCard value={data?.pubs ?? 0} label="Publicaciones por revisar" href="/admin/publicaciones" />
      <StatCard value={data?.reqs ?? 0} label="Solicitudes de vendedor" href="/admin/solicitudes" />
      <StatCard value={data?.docs ?? 0} label="Documentos pendientes" href="/admin/documentos" />
      <StatCard value={data?.users ?? 0} label="Usuarios registrados" href="/admin/usuarios" />
    </div>
  );
}

function PersonalData({ user }: { user: User }) {
  return (
    <div className="panel mt">
      <h2 className="section__title section__title--sm">Datos personales</h2>
      <dl className="data-list">
        <dt>Nombre completo</dt>
        <dd>{user.nombreCompleto}</dd>
        <dt>Correo electrónico</dt>
        <dd>{user.email}</dd>
        <dt>Teléfono</dt>
        <dd>{user.telefono || '—'}</dd>
        <dt>Rol</dt>
        <dd>{ROLE_LABEL[user.rol]}</dd>
      </dl>
      <Link href="/perfil" className="btn btn--link">
        ← Volver al resumen
      </Link>
    </div>
  );
}

function Security() {
  return (
    <div className="panel mt">
      <h2 className="section__title section__title--sm">Seguridad</h2>
      <p className="muted">
        Tu sesión se guarda en una cookie protegida (HttpOnly) que el navegador envía al servidor; ninguna página
        puede leerla. Cierra sesión cuando uses equipos compartidos.
      </p>
      <Link href="/perfil" className="btn btn--link">
        ← Volver al resumen
      </Link>
    </div>
  );
}
