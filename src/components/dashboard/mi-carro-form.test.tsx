import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('@/lib/actions/perfil-carro', () => ({ savePerfilCarroAction: vi.fn() }));

import { savePerfilCarroAction } from '@/lib/actions/perfil-carro';

import { MiCarroForm } from './mi-carro-form';

const save = vi.mocked(savePerfilCarroAction);

const perfil = {
  esRentado: true,
  rentaDia: 350,
  rentaSemana: 2100,
  rendimientoKmPorLitro: 12,
  precioLitro: 24.5,
  celularDia: 20,
  celularSemana: null,
};

describe('MiCarroForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('prefills the saved values and uses a decimal keypad on every field', () => {
    render(<MiCarroForm perfil={perfil} />);

    expect(screen.getByLabelText(/renta por día/i)).toHaveValue('350');
    expect(screen.getByLabelText(/renta por semana/i)).toHaveValue('2100');
    expect(screen.getByLabelText(/celular y recargas por semana/i)).toHaveValue('');
    for (const input of screen.getAllByRole('textbox')) {
      expect(input).toHaveAttribute('inputmode', 'decimal');
    }
  });

  it('starts blank and "rented" without a profile', () => {
    render(<MiCarroForm perfil={null} />);
    expect(screen.getByRole('button', { name: /rento mi carro/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByLabelText(/renta por día/i)).toHaveValue('');
  });

  it('hides the rent fields for an own car', () => {
    render(<MiCarroForm perfil={perfil} />);
    fireEvent.click(screen.getByRole('button', { name: /es mío/i }));
    expect(screen.queryByLabelText(/renta por día/i)).toBeNull();
    expect(screen.getByLabelText(/precio de la gasolina/i)).toBeInTheDocument();
  });

  it('saves exactly what was typed, with no derivation between day and week', async () => {
    save.mockResolvedValue({ ok: true });
    render(<MiCarroForm perfil={null} />);

    fireEvent.change(screen.getByLabelText(/renta por día/i), { target: { value: '350' } });
    fireEvent.change(screen.getByLabelText(/precio de la gasolina/i), {
      target: { value: '24.5' },
    });
    fireEvent.click(screen.getByRole('button', { name: /guardar mi carro/i }));

    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    expect(save).toHaveBeenCalledWith({
      esRentado: true,
      rentaDia: 350,
      rentaSemana: null,
      rendimientoKmPorLitro: null,
      precioLitro: 24.5,
      celularDia: null,
      celularSemana: null,
    });
    expect(await screen.findByRole('status')).toHaveTextContent(/guardamos los datos/i);
  });

  it('strips non-numeric characters as the user types', () => {
    render(<MiCarroForm perfil={null} />);
    const input = screen.getByLabelText(/renta por día/i);
    fireEvent.change(input, { target: { value: 'a3b5.0.5' } });
    expect(input).toHaveValue('35.05');
  });

  it.each([
    ['invalid', /fuera de rango/i],
    ['auth', /sesión terminó/i],
    ['error', /no se pudo guardar/i],
  ] as const)('shows an alert for "%s"', async (reason, text) => {
    save.mockResolvedValue({ ok: false, reason });
    render(<MiCarroForm perfil={null} />);
    fireEvent.click(screen.getByRole('button', { name: /guardar mi carro/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
  });
});
