import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import PrivacidadPage from './page';

afterEach(cleanup);

describe('PrivacidadPage', () => {
  it('discloses that Mercado Pago receives the account email to charge Pro', () => {
    render(<PrivacidadPage />);

    expect(screen.getByText(/enviamos tu correo a Mercado Pago/)).toBeDefined();
  });
});
