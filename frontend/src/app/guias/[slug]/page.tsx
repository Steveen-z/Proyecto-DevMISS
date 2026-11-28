import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SafeImage } from '@/presentation/components/ui/SafeImage';
import { findGuia, GUIAS } from '@/presentation/data/guias';

export function generateStaticParams() {
  return GUIAS.map((g) => ({ slug: g.slug }));
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guia = findGuia(slug);
  if (!guia) notFound();

  return (
    <article className="container section article">
      <Link href="/guias" className="btn btn--link">
        ← Todas las guías
      </Link>
      <h1 className="page-title">{guia.titulo}</h1>
      <p className="article__lead">{guia.resumen}</p>
      <SafeImage src={guia.imagen} alt="" className="article__img" loading="eager" />
      {guia.secciones.map((s) => (
        <section key={s.titulo}>
          <h2 className="article__h2">{s.titulo}</h2>
          {s.parrafos.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
      ))}
      <div className="article__cta">
        <Link href="/comprar" className="btn btn--teal">
          Ver propiedades
        </Link>
        <Link href="/vender" className="btn btn--outline">
          Quiero vender
        </Link>
      </div>
    </article>
  );
}
