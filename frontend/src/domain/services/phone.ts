/**
 * Números de teléfono de El Salvador (+503).
 * Los celulares tienen 8 dígitos y empiezan con 6 o 7 (los fijos empiezan con 2).
 */
export const SV_COUNTRY_CODE = '503';

/** Deja sólo los 8 dígitos locales (acepta "7000-0000", "+503 7000 0000", "50370000000"). */
export function localDigits(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.length === 11 && d.startsWith(SV_COUNTRY_CODE)) d = d.slice(3);
  return d;
}

export function isSalvadoranMobile(raw: string): boolean {
  return /^[67]\d{7}$/.test(localDigits(raw));
}

/** Formato internacional sin "+" ni espacios, como lo pide wa.me (ej. 50370000000). */
export function toWhatsAppNumber(raw: string): string {
  return `${SV_COUNTRY_CODE}${localDigits(raw)}`;
}

/** Formato para mostrar: +503 7000-0000 */
export function formatPhone(raw: string): string {
  const d = localDigits(raw);
  return d.length === 8 ? `+503 ${d.slice(0, 4)}-${d.slice(4)}` : raw;
}

/** Enlace oficial "click to chat" de WhatsApp con mensaje prellenado. */
export function whatsAppLink(raw: string, mensaje: string): string {
  return `https://wa.me/${toWhatsAppNumber(raw)}?text=${encodeURIComponent(mensaje)}`;
}