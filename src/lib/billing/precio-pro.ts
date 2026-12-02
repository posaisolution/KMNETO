// Single source of truth for the Pro monthly price (MXN).

const MAX_PRECIO_PRO = 100000;
const PRECIO_RE = /^\d+(\.\d{1,2})?$/;

/**
 * Parses a price from an env string. Accepts only plain positive decimals
 * (up to 2 decimals, at most 100000); anything else returns the fallback.
 */
export function parsePrecioPro(raw: string | undefined, fallback = 149): number {
  if (raw === undefined) return fallback;
  const trimmed = raw.trim();
  if (!PRECIO_RE.test(trimmed)) return fallback;
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value <= 0 || value > MAX_PRECIO_PRO) return fallback;
  return value;
}

/** Whole prices render without decimals; others with 2 decimals. */
export function formatPrecioPro(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

// Must be a direct static reference: Next inlines NEXT_PUBLIC_* at build time
// only for literal `process.env.NAME` access, not for `process.env[key]`.
// Changing it requires a redeploy.
export const PRECIO_PRO_MXN = parsePrecioPro(process.env.NEXT_PUBLIC_PRO_PRICE_MXN);
