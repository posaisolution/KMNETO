import { describe, expect, it } from 'vitest';

import { buildCheckoutUrl, CHECKOUT_URL } from './checkout';

describe('buildCheckoutUrl', () => {
  it('points to the Hotmart checkout', () => {
    expect(CHECKOUT_URL).toBe('https://pay.hotmart.com/S108751658K');
  });

  it('returns the base URL when there is no query string', () => {
    expect(buildCheckoutUrl(CHECKOUT_URL, '')).toBe(CHECKOUT_URL);
    expect(buildCheckoutUrl(CHECKOUT_URL, '?')).toBe(CHECKOUT_URL);
  });

  it('forwards the query string untouched', () => {
    const search = '?utm_source=fb&utm_campaign=chofer%20mx&fbclid=Ab_1-2&x=a+b&x=c';
    expect(buildCheckoutUrl(CHECKOUT_URL, search)).toBe(`${CHECKOUT_URL}${search}`);
  });

  it('appends with & when the base already has a query', () => {
    expect(buildCheckoutUrl(`${CHECKOUT_URL}?off=1`, '?utm_source=ig')).toBe(
      `${CHECKOUT_URL}?off=1&utm_source=ig`,
    );
  });
});
