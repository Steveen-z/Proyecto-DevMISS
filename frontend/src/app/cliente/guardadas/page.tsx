'use client';

import type { Property } from '@/domain/entities/Property';
import { useCases } from '@/infrastructure/di/container';
import { PanelShell } from '@/presentation/components/layout/PanelShell';
import { RequireRole } from '@/presentation/components/layout/RequireRole';
import { PropertyCard } from '@/presentation/components/property/PropertyCard';
import { EmptyState, Loading } from '@/presentation/components/ui/Feedback';
import { useAsync } from '@/presentation/hooks/useAsync';
import { useFavorites } from '@/presentation/hooks/useFavorites';

export default function SavedPage() {
  return (
    <RequireRole roles={['CLIENTE', 'VENDEDOR']}>
      <Saved />
    </RequireRole>
  );
}

function Saved() {
  const fav = useFavorites();
  const { data, loading, error } = useAsync(
    async () => {
      const list = await Promise.all(fav.ids.map((id) => useCases.getPropertyDetail.execute(id)));
      return list.filter((p): p is Property => !!p);
    },
    [fav.ids.join(',')],
  );

  return (
    <PanelShell title="Propiedades guardadas" description="Las propiedades que marcaste con el corazón para verlas después.">
      {error && <div className="alert alert--error">{error}</div>}
      {loading ? (
        <Loading />
      ) : !data?.length ? (
        <EmptyState
          title="Aún no guardas propiedades"
          text="Toca el corazón de cualquier propiedad del catálogo para guardarla aquí."
          action={{ href: '/', label: 'Explorar propiedades' }}
        />
      ) : (
        <div className="grid grid--2">
          {data.map((p) => (
            <PropertyCard key={p.id} property={p} favorite onToggleFavorite={fav.toggle} />
          ))}
        </div>
      )}
    </PanelShell>
  );
}
