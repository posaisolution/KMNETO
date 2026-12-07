import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { CHECKOUT_URL } from '@/lib/excel/checkout';
import { trackCheckout } from '@/lib/excel/pixel';

import { BuyButton } from './buy-button';

vi.mock('@/lib/excel/pixel', () => ({ trackCheckout: vi.fn() }));

afterEach(() => {
  vi.mocked(trackCheckout).mockClear();
  cleanup();
  window.history.replaceState(null, '', '/');
});

describe('BuyButton', () => {
  it('links to the checkout', () => {
    render(<BuyButton placement="hero">Comprar</BuyButton>);

    expect(screen.getByRole('link', { name: 'Comprar' })).toHaveAttribute('href', CHECKOUT_URL);
  });

  it('forwards the landing query string to the checkout', () => {
    window.history.replaceState(null, '', '/excel?utm_source=fb&fbclid=abc123');

    render(<BuyButton placement="hero">Comprar</BuyButton>);

    expect(screen.getByRole('link', { name: 'Comprar' })).toHaveAttribute(
      'href',
      `${CHECKOUT_URL}?utm_source=fb&fbclid=abc123`,
    );
  });

  it('keeps utm_content and fbclid on the Hotmart link, in the received order', () => {
    const search = '?utm_source=facebook&utm_campaign=lanzamiento&utm_content=renta&fbclid=IwAR0_x-9';
    window.history.replaceState(null, '', `/excel${search}`);

    render(<BuyButton placement="hero">Comprar</BuyButton>);

    expect(screen.getByRole('link', { name: 'Comprar' })).toHaveAttribute(
      'href',
      `${CHECKOUT_URL}${search}`,
    );
  });

  it('reports the checkout intent on click', () => {
    render(<BuyButton placement="hero">Comprar</BuyButton>);
    const link = screen.getByRole('link', { name: 'Comprar' });
    link.addEventListener('click', (event) => event.preventDefault());

    fireEvent.click(link);

    expect(trackCheckout).toHaveBeenCalledTimes(1);
    expect(trackCheckout).toHaveBeenCalledWith('hero');
  });

  it('reports which button was clicked', () => {
    render(<BuyButton placement="price-top">Comprar</BuyButton>);
    const link = screen.getByRole('link', { name: 'Comprar' });
    link.addEventListener('click', (event) => event.preventDefault());

    fireEvent.click(link);

    expect(trackCheckout).toHaveBeenLastCalledWith('price-top');
  });
});
