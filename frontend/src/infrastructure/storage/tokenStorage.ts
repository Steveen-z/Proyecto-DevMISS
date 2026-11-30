/**
 * Guarda el token de sesión en el navegador (sólo si el backend lo devuelve
 * además de la cookie HttpOnly). Seguro de usar en SSR: en el servidor no hace nada.
 */
const KEY = 'inmobisv.token';

const hasWindow = () => typeof window !== 'undefined';

export const tokenStorage = {
  get(): string | null {
    if (!hasWindow()) return null;
    try {
      return window.localStorage.getItem(KEY);
    } catch {
      return null;
    }
  },
  set(token: string): void {
    if (!hasWindow()) return;
    try {
      window.localStorage.setItem(KEY, token);
    } catch {
      /* almacenamiento no disponible */
    }
  },
  clear(): void {
    if (!hasWindow()) return;
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* almacenamiento no disponible */
    }
  },
};
