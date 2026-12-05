import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { CHECKOUT_URL } from '@/lib/excel/checkout';
import { trackCheckout } from '@/lib/excel/pixel';

import { BuyButton } from './buy-button';

vi.mock('@/lib/excel/pixel', () => ({ trackCheckout: vi.fn() }));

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

  it('reports the checkout intent on click', () => {
    render(<BuyButton>Comprar</BuyButton>);
    const link = screen.getByRole('link', { name: 'Comprar' });
    link.addEventListener('click', (event) => event.preventDefault());

    fireEvent.click(link);

    expect(trackCheckout).toHaveBeenCalledTimes(1);
  });
});
