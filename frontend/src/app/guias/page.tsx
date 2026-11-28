import Link from 'next/link';
import { SafeImage } from '@/presentation/components/ui/SafeImage';
import { GUIAS } from '@/presentation/data/guias';

export const metadata = { title: 'Guías | MB InmobiSV' };

export default function GuidesPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1 className="page-hero__title">Guías para comprar y vender</h1>
          <p className="page-hero__lead">Consejos prácticos para tomar mejores decisiones con tu propiedad.</p>
        </div>
      </section>
      <div className="container section">
        <div className="grid guides">
          {GUIAS.map((g) => (
            <Link key={g.slug} href={`/guias/${g.slug}`} className="card guide-card">
              <div className="card__media">
                <SafeImage src={g.imagen} alt="" />
              </div>
              <div className="card__body">
                <p className="guide-card__meta">Lectura de {g.minutos} min</p>
                <h2 className="card__title">{g.titulo}</h2>
                <p className="muted small">{g.resumen}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
