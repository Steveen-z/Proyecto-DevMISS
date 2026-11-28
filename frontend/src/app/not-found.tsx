import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container section">
      <div className="empty">
        <h3>Página no encontrada</h3>
        <p>La dirección que buscas no existe.</p>
        <Link href="/" className="btn btn--teal">
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
