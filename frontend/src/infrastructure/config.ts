/** URL base del backend, incluyendo el prefijo global (ej. http://localhost:3000/api). */
const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

export const config = {
  apiUrl,
  /** Origen del backend sin el prefijo /api (para armar URLs de imágenes subidas). */
  apiOrigin: apiUrl.replace(/\/api$/, ''),
  /** Si no hay URL configurada o USE_MOCK=true se usan datos de prueba. */
  useMock: process.env.NEXT_PUBLIC_USE_MOCK === 'true' || apiUrl === '',
};
