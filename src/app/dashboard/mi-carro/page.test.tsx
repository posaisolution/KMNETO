import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import MiCarroPage from './page';
import { getPerfilCarro } from '@/lib/actions/perfil-carro';
import { auth } from '@/lib/auth';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/actions/perfil-carro', () => ({
  getPerfilCarro: vi.fn(),
  savePerfilCarroAction: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT:${to}`);
  }),
}));

describe('MiCarroPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('redirects anonymous visitors to login and reads no profile', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    await expect(MiCarroPage()).rejects.toThrow('REDIRECT:/login?next=%2Fdashboard%2Fmi-carro');
    expect(getPerfilCarro).not.toHaveBeenCalled();
  });

  it('renders the form with the saved profile for a signed-in driver', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(getPerfilCarro).mockResolvedValue({
      esRentado: true,
      rentaDia: 350,
      rentaSemana: null,
      rendimientoKmPorLitro: null,
      precioLitro: null,
      celularDia: null,
      celularSemana: null,
    });
    render(await MiCarroPage());

    expect(screen.getByRole('heading', { level: 1, name: 'Mi carro' })).toBeInTheDocument();
    expect(screen.getByLabelText(/renta por día/i)).toHaveValue('350');
    expect(screen.getByRole('link', { name: /volver al historial/i })).toHaveAttribute(
      'href',
      '/dashboard',
    );
  });
});
