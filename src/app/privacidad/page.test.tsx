import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import PrivacidadPage from './page';

afterEach(cleanup);

describe('PrivacidadPage', () => {
  it('discloses that Mercado Pago receives the account email to charge Pro', () => {
    render(<PrivacidadPage />);

    expect(screen.getByText(/enviamos tu correo a Mercado Pago/)).toBeDefined();
  });

  it('discloses that Resend receives the account email to deliver messages', () => {
    render(<PrivacidadPage />);

    expect(screen.getByText(/a través de Resend/)).toBeDefined();
  });

  it('discloses the Meta pixel on /excel, its consent and how to withdraw it', () => {
    render(<PrivacidadPage />);

    expect(screen.getByText(/píxel de Meta, solo si lo aceptas/)).toBeDefined();
    expect(screen.getByText(/«Cambiar preferencias de cookies»/)).toBeDefined();
  });

  it('does not claim that nothing is used for advertising', () => {
    render(<PrivacidadPage />);

    expect(screen.queryByText(/no los usamos para publicidad/)).toBeNull();
  });

  it('gives the working contact address and not the retired one', () => {
    const { container } = render(<PrivacidadPage />);

    expect(screen.getAllByText(/acadevly@gmail\.com/)).toHaveLength(2);
    expect(container.textContent).not.toContain('privacidad@kmneto.app');
  });

  it('discloses that the WhatsApp contact button hands the user off to WhatsApp', () => {
    render(<PrivacidadPage />);

    expect(screen.getByText(/botón de contacto por WhatsApp/)).toBeDefined();
    expect(screen.getByText(/KmNeto no guarda esa conversación/)).toBeDefined();
  });

  it('tells users they can delete their account and all saved data from Mi cuenta', () => {
    const { container } = render(<PrivacidadPage />);

    expect(container.textContent).toContain(
      'Puedes eliminar tu cuenta y todos tus datos guardados desde Mi cuenta.',
    );
  });
});
