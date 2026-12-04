import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';

import Home from './page';

afterEach(cleanup);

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
