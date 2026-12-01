export const CHECKOUT_URL = 'https://pay.hotmart.com/S108751658K';

/**
 * Appends the landing query string to the checkout URL without re-encoding it,
 * so ad parameters (utm_*, fbclid, ...) reach Hotmart exactly as received.
 */
export function buildCheckoutUrl(base: string, search: string): string {
  const query = search.replace(/^\?/, '');

  if (!query) {
    return base;
  }

  const separator = base.includes('?') ? '&' : '?';

  return `${base}${separator}${query}`;
}
