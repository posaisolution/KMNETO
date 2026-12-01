import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

import { CHECKOUT_URL } from '@/lib/excel/checkout';

import { BuyButton } from './buy-button';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

describe('BuyButton', () => {
  it('links to the checkout', () => {
    render(<BuyButton>Comprar</BuyButton>);

    expect(screen.getByRole('link', { name: 'Comprar' })).toHaveAttribute('href', CHECKOUT_URL);
  });

  it('forwards the landing query string to the checkout', () => {
    window.history.replaceState(null, '', '/excel?utm_source=fb&fbclid=abc123');

    render(<BuyButton>Comprar</BuyButton>);

    expect(screen.getByRole('link', { name: 'Comprar' })).toHaveAttribute(
      'href',
      `${CHECKOUT_URL}?utm_source=fb&fbclid=abc123`,
    );
  });
});
