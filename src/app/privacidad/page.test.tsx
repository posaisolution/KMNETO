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

  it('discloses the Meta pixel, its consent and how to withdraw it', () => {
    render(<PrivacidadPage />);

    expect(screen.getByText(/píxel de Meta, solo si lo aceptas/)).toBeDefined();
    expect(screen.getByText(/«Cambiar preferencias de cookies»/)).toBeDefined();
  });

  it('covers both the main page and /excel, and names the events in plain words', () => {
    render(<PrivacidadPage />);

    const title = screen.getByRole('heading', { name: /Píxel de Meta y cookies/ });
    expect(title.textContent).toMatch(/página principal/);
    expect(title.textContent).toMatch(/Excel/);

    const body = screen.getByText(/píxel de Meta, solo si lo aceptas/).textContent ?? '';
    expect(body).toContain('página principal');
    expect(body).toContain('/excel');
    expect(body).toMatch(/tocaste el botón de calcular/);
    expect(body).toMatch(/secciones/);
    expect(body).toMatch(/botón de compra/);
  });

  it('says the pixel is not used in the calculator or the account pages', () => {
    render(<PrivacidadPage />);

    const body = screen.getByText(/píxel de Meta, solo si lo aceptas/).textContent ?? '';
    expect(body).toMatch(/No lo usamos en la calculadora ni en tu cuenta/);
  });

  it('explains consent for both pages and that earlier choices are asked again', () => {
    render(<PrivacidadPage />);

    const body = screen.getByText(/«Cambiar preferencias de cookies»/).textContent ?? '';
    expect(body).toContain('página principal');
    expect(body).toContain('/excel');
    expect(body).toMatch(/volvemos a preguntarte/);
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

  it('tells users they can delete their account and all saved data from Mi cuenta', () => {
    const { container } = render(<PrivacidadPage />);

    expect(container.textContent).toContain(
      'Puedes eliminar tu cuenta y todos tus datos guardados desde Mi cuenta.',
    );
  });
});
