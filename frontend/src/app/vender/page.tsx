'use client';

import Link from 'next/link';
import { useAuth } from '@/presentation/context/AuthContext';

const PASOS = [
  { titulo: 'Crea tu cuenta', texto: 'El registro es gratis. Tu cuenta empieza como cliente.' },
  { titulo: 'Solicita ser vendedor', texto: 'Cuéntanos qué propiedades quieres vender; un administrador revisa tu solicitud.' },
  { titulo: 'Publica tu propiedad', texto: 'Sube fotos, marca la ubicación en el mapa y adjunta la escritura.' },
  { titulo: 'Recibe consultas', texto: 'Cuando se aprueba, aparece en el catálogo y respondes a los interesados desde tu panel.' },
];

/** Página "Vender": explica el proceso y ofrece el siguiente paso según el rol. */
export default function SellPage() {
  const { user, loading } = useAuth();

  const cta = !user
    ? { href: '/registro', label: 'Crear cuenta gratis', hint: '¿Ya tienes cuenta? Inicia sesión y solicita ser vendedor.' }
    : user.rol === 'CLIENTE'
      ? { href: '/cliente/ser-vendedor', label: 'Solicitar ser vendedor', hint: 'Tu cuenta es de cliente: el siguiente paso es enviar tu solicitud.' }
      : user.rol === 'VENDEDOR'
        ? { href: '/publicar', label: 'Publicar propiedad', hint: 'Ya eres vendedor: publica tu próxima propiedad.' }
        : { href: '/admin/solicitudes', label: 'Revisar solicitudes de vendedor', hint: 'Como administrador, apruebas a los nuevos vendedores.' };

  const current = !user ? 0 : user.rol === 'CLIENTE' ? 1 : 2;

  return (
    <>
      <section className="page-hero page-hero--sell">
        <div className="container">
          <h1 className="page-hero__title">Vende tu propiedad con InmobiSV</h1>
          <p className="page-hero__lead">Llega a compradores de los 14 departamentos. Publicar es gratis y cada anuncio se revisa para que el catálogo sea confiable.</p>
          {!loading && (
            <Link href={cta.href} className="btn btn--teal btn--lg">
              {cta.label}
            </Link>
          )}
        </div>
      </section>

      <div className="container section">
        <h2 className="section__title">Cómo funciona</h2>
        <ol className="steps steps--4">
          {PASOS.map((p, i) => (
            <li key={p.titulo} className={i < current ? 'is-done' : i === current ? 'is-current' : ''}>
              <strong>
                {i + 1}. {p.titulo}
              </strong>
              <span>{p.texto}</span>
            </li>
          ))}
        </ol>
        {!loading && <p className="muted">{cta.hint}</p>}

        <div className="sell-grid">
          <div className="panel">
            <h3 className="box-title">Qué necesitas</h3>
            <ul className="check-list">
              <li>Fotos claras de la propiedad (hasta 10)</li>
              <li>Precio, área y número de habitaciones y baños</li>
              <li>Ubicación exacta (la marcas en el mapa)</li>
              <li>Escritura o solvencia en PDF o imagen (recomendado)</li>
            </ul>
          </div>
          <div className="panel">
            <h3 className="box-title">¿Tienes dudas?</h3>
            <p className="muted">Lee la guía para publicar mejor o escríbenos.</p>
            <div className="row-actions">
              <Link href="/guias/vender-mas-rapido" className="btn btn--outline">
                Leer la guía
              </Link>
              <a href="mailto:ventas@inmobisv.com" className="btn btn--link">
                ventas@inmobisv.com
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
