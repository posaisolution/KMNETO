import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';

import Home from './page';

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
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
