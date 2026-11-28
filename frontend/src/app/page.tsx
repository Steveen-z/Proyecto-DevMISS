'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { PropertyFilters } from '@/domain/entities/Property';
import { useCases } from '@/infrastructure/di/container';
import { HeroSearch } from '@/presentation/components/property/HeroSearch';
import { PropertyExplorer } from '@/presentation/components/property/PropertyExplorer';
import { useAuth } from '@/presentation/context/AuthContext';
import { CLIENT_BANNER, GUEST_BANNER } from '@/presentation/roles/roleConfig';

export default function HomePage() {
  const [search, setSearch] = useState<PropertyFilters | undefined>(undefined);
  // Cambiar la clave reinicia los campos del buscador al quitar la búsqueda.
  const [searchKey, setSearchKey] = useState(0);

  return (
    <>
      <section className="hero">
        <div className="hero__inner">
          <h1 className="hero__title">Compra y venta de casas, lotes y terrenos en El Salvador</h1>
          <p className="hero__lead">Encuentra tu propiedad ideal con InmobiSV: publicaciones revisadas en los 14 departamentos del país.</p>
          <HeroSearch
            key={searchKey}
            onSearch={(f) => {
              setSearch({ ...f });
              document.getElementById('propiedades')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        </div>
      </section>

      <RoleBanner />

      <PropertyExplorer
        title="Encuentra propiedades"
        initialFilters={search}
        showFilters={false}
        onClearSearch={() => {
          setSearch(undefined);
          setSearchKey((k) => k + 1);
        }}
      />
    </>
  );
}

interface Banner {
  title: string;
  text: string;
  cta: { href: string; label: string };
}

/**
 * Banner de inicio según el rol. Sólo muestra lo que a cada uno le sirve y que no
 * está ya en el encabezado; si no hay nada pendiente, no aparece.
 */
function RoleBanner() {
  const { user, loading } = useAuth();
  const [banner, setBanner] = useState<Banner | null>(null);

  useEffect(() => {
    let cancelled = false;
    const set = (b: Banner | null) => !cancelled && setBanner(b);
    setBanner(null);

    if (!user) {
      set(GUEST_BANNER);
    } else if (user.rol === 'CLIENTE') {
      useCases.getMyRoleRequests
        .execute()
        .then((reqs) =>
          set(
            reqs.some((r) => r.estado === 'PENDIENTE')
              ? {
                  title: 'Tu solicitud para vender está en revisión',
                  text: 'Te avisaremos cuando el administrador la apruebe. Mientras tanto, sigue explorando propiedades.',
                  cta: { href: '/cliente/ser-vendedor', label: 'Ver mi solicitud' },
                }
              : CLIENT_BANNER,
          ),
        )
        .catch(() => set(CLIENT_BANNER));
    } else if (user.rol === 'VENDEDOR') {
      useCases.getReceivedInquiries
        .execute()
        .then((list) => {
          const n = list.filter((i) => i.estado === 'PENDIENTE').length;
          set(
            n > 0
              ? {
                  title: `Tienes ${n} ${n === 1 ? 'consulta' : 'consultas'} sin responder`,
                  text: 'Los compradores valoran una respuesta rápida. Respóndeles desde tu panel.',
                  cta: { href: '/vendedor/consultas', label: 'Responder consultas' },
                }
              : null,
          );
        })
        .catch(() => set(null));
    } else {
      Promise.all([useCases.admin.listPublications('PENDIENTE'), useCases.admin.listRoleRequests()])
        .then(([pubs, reqs]) => {
          const p = pubs.length;
          const r = reqs.filter((x) => x.estado === 'PENDIENTE').length;
          if (p + r === 0) return set(null);
          const parts = [
            p > 0 && `${p} ${p === 1 ? 'publicación' : 'publicaciones'}`,
            r > 0 && `${r} ${r === 1 ? 'solicitud de vendedor' : 'solicitudes de vendedor'}`,
          ].filter(Boolean);
          set({
            title: `Pendiente de revisión: ${parts.join(' y ')}`,
            text: 'Revisa lo nuevo para mantener el catálogo confiable.',
            cta: p > 0 ? { href: '/admin/publicaciones', label: 'Moderar publicaciones' } : { href: '/admin/solicitudes', label: 'Ver solicitudes' },
          });
        })
        .catch(() => set(null));
    }
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (loading || !banner) return <div className="banner-space" />;

  return (
    <div className="container">
      <div className="role-banner">
        <div>
          <h2>{banner.title}</h2>
          <p>{banner.text}</p>
        </div>
        <Link href={banner.cta.href} className="btn btn--dark">
          {banner.cta.label}
        </Link>
      </div>
    </div>
  );
}
