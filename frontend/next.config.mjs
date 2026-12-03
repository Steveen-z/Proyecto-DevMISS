/**
 * BACKEND_URL (solo en el servidor de Next, p. ej. en Vercel): origen del backend sin /api,
 * por ejemplo https://inmobisv-api.onrender.com.
 * Si está definida, Next reenvía /api/* y /uploads/* al backend. Así el navegador habla
 * solo con el dominio del frontend y la cookie de sesión es "first-party"
 * (los navegadores bloquean cada vez más las cookies de terceros entre dominios distintos).
 * En ese caso se usa NEXT_PUBLIC_API_URL=/api.
 */
const backendUrl = (process.env.BACKEND_URL ?? '').replace(/\/+$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    if (!backendUrl) return [];
    return [
      { source: '/api/:path*', destination: `${backendUrl}/api/:path*` },
      { source: '/uploads/:path*', destination: `${backendUrl}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
