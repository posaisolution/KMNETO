/**
 * WhatsApp contact button helpers (pure, no UI).
 *
 * Environment variables (both NEXT_PUBLIC_*, so Next inlines them at build time;
 * changing them requires a redeploy):
 * - NEXT_PUBLIC_WHATSAPP_NUMBER: international number, digits only and without "+"
 *   (Mexico: "52" followed by the 10 digits). Spaces, dashes and parentheses are
 *   tolerated. If missing or invalid, the button is not rendered.
 * - NEXT_PUBLIC_WHATSAPP_ENABLED: master switch. "false" or "0" (any case) hides the
 *   button; any other value or unset leaves it enabled.
 *
 * The real number lives only in the deployment environment, never in the repo.
 */

const MIN_DIGITS = 11;
const MAX_DIGITS = 15; // E.164 maximum

/** Returns the digits-only number, or null when it is missing or not plausible. */
export function normalizarNumero(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const limpio = raw.replace(/[\s+\-().]/g, '');
  if (!/^[1-9]\d*$/.test(limpio)) return null;
  if (limpio.length < MIN_DIGITS || limpio.length > MAX_DIGITS) return null;
  return limpio;
}

export function whatsappHabilitado(env: { numero?: string; habilitado?: string }): boolean {
  if (normalizarNumero(env.numero) === null) return false;
  const switchValue = (env.habilitado ?? '').trim().toLowerCase();
  return switchValue !== 'false' && switchValue !== '0';
}

export function enlaceWhatsapp(numero: string, mensaje: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}
