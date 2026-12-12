import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';

import { CONSENT_KEY } from '@/lib/excel/consent';
import { trackCalculator, trackSection } from '@/lib/excel/pixel';
import { excelMessages } from '@/lib/i18n/excel';

import Home from './page';

vi.mock('@/lib/excel/pixel', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/excel/pixel')>()),
  startPixel: vi.fn(),
  stopPixel: vi.fn(),
  trackCalculator: vi.fn(),
  trackSection: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.mocked(trackCalculator).mockClear();
  vi.mocked(trackSection).mockClear();
  window.localStorage.clear();
});

describe('main landing trust block', () => {
  it('lists only the verified facts and links the privacy notice', () => {
    render(<Home />);

    const block = screen.getByRole('region', { name: 'Lo que puedes dar por hecho' });

    expect(within(block).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Calcular es gratis y sin registro.',
      'No te pedimos la contraseña de tus plataformas ni nos conectamos con ellas.',
      'El pago de KmNeto Pro lo procesa Mercado Pago.',
      'Cancelas Pro desde “Mi cuenta” y conservas el acceso hasta la fecha que ya pagaste.',
    ]);
    expect(within(block).getByRole('link', { name: 'Aviso de privacidad' })).toHaveAttribute(
      'href',
      '/privacidad',
    );
  });
});

describe('main landing sample card', () => {
  it('labels the hero figures as an example, not the visitor numbers', () => {
    render(<Home />);

    const card = screen.getByTestId('sample-card');

    expect(within(card).getByText('EJEMPLO · NO SON TUS CIFRAS')).toBeInTheDocument();
    expect(within(card).getByText('$512.62')).toBeInTheDocument();
    expect(within(card).getByText(/Margen 36\.6%/)).toBeInTheDocument();
    expect(within(card).getByText(/\$88\.74\/hr mínimo/)).toBeInTheDocument();
  });
});

describe('main landing hero', () => {
  it('puts the primary button right after the headline, before the subtitle', () => {
    const { container } = render(<Home />);
    const hero = container.querySelector('#hero') as HTMLElement;
    const h1 = hero.querySelector('h1') as HTMLElement;
    const button = within(hero).getByRole('link', { name: /Calcular mi ganancia/ });
    const subtitle = within(hero).getByText(/KmNeto suma gasolina/);

    expect(h1.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(button.compareDocumentPosition(subtitle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(button).toHaveAttribute('href', '/calculadora');
  });

  it('states the conditions under the button using only verified facts', () => {
    render(<Home />);

    expect(screen.getByText('Gratis y sin registro · Listo en 60 segundos')).toBeInTheDocument();
  });

  it('keeps the secondary link as plain text so it does not compete', () => {
    const { container } = render(<Home />);
    const hero = container.querySelector('#hero') as HTMLElement;
    const secondary = within(hero).getByRole('link', { name: 'Ver cómo funciona' });

    expect(secondary).toHaveAttribute('href', '#como-funciona');
    expect(secondary.className).not.toContain('border-line-strong');
  });
});

describe('main landing sticky bar', () => {
  it('marks the hero as the element the bar waits for', () => {
    const { container } = render(<Home />);

    expect(container.querySelector('#hero')).not.toBeNull();
    expect(container.querySelector('#hero h1')).not.toBeNull();
  });
});

describe('main landing WhatsApp button', () => {
  it('shows the app-wording WhatsApp link when configured', () => {
    vi.stubEnv('NEXT_PUBLIC_WHATSAPP_NUMBER', '525500000000');
    render(<Home />);

    const link = screen.getByRole('link', { name: 'Escríbenos por WhatsApp' });
    expect(link.getAttribute('href')).toContain(
      encodeURIComponent('Hola, soy usuario de KmNeto y tengo una duda'),
    );
  });

  it('hides it when the switch is off', () => {
    vi.stubEnv('NEXT_PUBLIC_WHATSAPP_NUMBER', '525500000000');
    vi.stubEnv('NEXT_PUBLIC_WHATSAPP_ENABLED', 'false');
    render(<Home />);

    expect(screen.queryByRole('link', { name: 'Escríbenos por WhatsApp' })).toBeNull();
  });
});

describe('main landing measurement', () => {
  const consent = excelMessages.consent;

  it('shows no banner and no cookie control without a valid pixel id', () => {
    vi.stubEnv('NEXT_PUBLIC_META_PIXEL_ID', '');
    render(<Home />);

    expect(screen.queryByRole('region', { name: consent.title })).toBeNull();
    expect(screen.queryByRole('button', { name: consent.change })).toBeNull();
  });

  it('asks for consent in the page flow, before the header, and offers the settings in the footer', () => {
    vi.stubEnv('NEXT_PUBLIC_META_PIXEL_ID', '1235899107142017');
    const { container } = render(<Home />);

    const banner = screen.getByRole('region', { name: consent.title });
    expect(banner.className).not.toMatch(/\b(fixed|sticky|absolute)\b/);
    expect(
      banner.compareDocumentPosition(container.querySelector('header') as HTMLElement) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      within(container.querySelector('footer') as HTMLElement).getByRole('button', {
        name: consent.change,
      }),
    ).toBeInTheDocument();
  });

  it.each([
    ['hero', () => within(document.querySelector('#hero') as HTMLElement).getByRole('link', { name: /Calcular mi ganancia/ })],
    ['bottom', () => screen.getByRole('link', { name: 'Empezar a calcular' })],
  ] as const)('reports the %s calculator button click with only its placement', (placement, find) => {
    render(<Home />);

    fireEvent.click(find());

    expect(vi.mocked(trackCalculator).mock.calls).toEqual([[placement]]);
  });

  it('reports the four landing sections once accepted, with fixed labels', () => {
    vi.stubEnv('NEXT_PUBLIC_META_PIXEL_ID', '1235899107142017');
    window.localStorage.setItem(CONSENT_KEY, 'accepted');
    const observers: { callback: (entries: unknown[]) => void; targets: Element[] }[] = [];
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        private readonly targets: Element[] = [];
        constructor(callback: (entries: unknown[]) => void) {
          observers.push({ callback, targets: this.targets });
        }
        observe(element: Element) {
          this.targets.push(element);
        }
        unobserve() {}
        disconnect() {}
      },
    );
    render(<Home />);

    act(() =>
      observers.forEach(({ callback, targets }) =>
        callback(targets.map((target) => ({ isIntersecting: true, target }))),
      ),
    );

    expect(vi.mocked(trackSection).mock.calls.map(([name]) => name).sort()).toEqual(
      ['como-funciona', 'confianza', 'preguntas', 'que-es'].sort(),
    );
  });
});
