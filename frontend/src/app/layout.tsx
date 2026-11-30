import type { Metadata } from 'next';
import Link from 'next/link';
import { Inter } from 'next/font/google';
import { Header } from '@/presentation/components/layout/Header';
import { AuthProvider } from '@/presentation/context/AuthContext';
import './globals.css';

const sans = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'MB InmobiSV | Casas, lotes y terrenos en El Salvador',
  description: 'Compra y venta de casas, lotes y terrenos en El Salvador.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={sans.variable}>
      <body>
        <AuthProvider>
          <Header />
          <main className="main">{children}</main>
          <footer className="footer">
            <div className="footer__inner">
              <span>© {new Date().getFullYear()} MB InmobiSV · Compra y venta de propiedades en El Salvador</span>
              <nav
                className="footer__links"
                aria-label="Pie de página"
                style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '22px' }}
              >
                <Link href="/comprar">Comprar</Link>
                <Link href="/vender">Vender</Link>
                <Link href="/lotes-y-terrenos">Lotes y Terrenos</Link>
                <Link href="/guias">Guías</Link>
              </nav>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
