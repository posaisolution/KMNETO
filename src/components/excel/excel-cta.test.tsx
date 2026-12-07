import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

import { EXCEL_PRICE } from '@/lib/i18n/excel';
import { messages } from '@/lib/i18n/messages';

import { ExcelCta } from './excel-cta';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

describe('ExcelCta', () => {
  it('links to the Excel landing page', () => {
    render(<ExcelCta />);

    expect(screen.getByRole('link', { name: messages.excelCta.button })).toHaveAttribute(
      'href',
      '/excel',
    );
  });

  it('forwards the ad query string so attribution survives the hop', () => {
    window.history.replaceState(null, '', '/calculadora?utm_source=fb&fbclid=abc123');

    render(<ExcelCta />);

    expect(screen.getByRole('link', { name: messages.excelCta.button })).toHaveAttribute(
      'href',
      '/excel?utm_source=fb&fbclid=abc123',
    );
  });

  it('states it is a one-time payment', () => {
    render(<ExcelCta />);

    expect(screen.getByText(messages.excelCta.note)).toBeInTheDocument();
  });

  it('offers the full Excel with the price taken from the /excel constant', () => {
    render(<ExcelCta />);

    expect(
      screen.getByText(
        '¿Quieres guardar este cálculo por día y por app, y ver qué días te dejan más?',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Llévate el Excel completo por ${EXCEL_PRICE} pago único →`),
    ).toBeInTheDocument();
    expect(EXCEL_PRICE).toBe('$149');
  });
});
