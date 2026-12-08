import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

import DashboardPage from './page';
import { auth } from '@/lib/auth';
import { getAccesoPro } from '@/lib/billing/acceso-usuario';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/billing/acceso-usuario', () => ({ getAccesoPro: vi.fn() }));
vi.mock('@/lib/actions/auth', () => ({ logoutAction: vi.fn() }));
vi.mock('@/components/dashboard/periodo-actions', () => ({
  PeriodoActions: ({ canEdit }: { canEdit: boolean }) => (
    <span data-testid="actions" data-can-edit={String(canEdit)} />
  ),
}));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    periodo: {
      findMany: vi.fn(async () => []),
    },
  },
}));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT:${to}`);
  }),
}));

const accesoMock = vi.mocked(getAccesoPro);
const findMany = vi.mocked(prisma.periodo.findMany);

const periodo = {
  id: 'p1',
  tipo: 'dia',
  fechaInicio: new Date('2026-12-01T12:00:00Z'),
  viajes: 10,
  horasConectado: 8,
  km: 100,
  ingresoPlataforma: 900,
  propinasYEfectivo: null,
  rentaPeriodo: null,
  celularRecargasPeriodo: null,
  gastoRealGasolina: 200,
  rendimientoKmPorLitro: null,
  precioLitro: null,
  otrosGastosPeriodo: null,
  imprevistos: [],
};

function acceso(isPro: boolean) {
  return { isPro, paidUntil: null, status: null, inGrace: false };
}

describe('DashboardPage history gating', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1', name: 'Ana' } } as never);
  });

  it.each([false, true])('shows saved records; editing only with Pro (%s)', async (isPro) => {
    accesoMock.mockResolvedValue(acceso(isPro));
    findMany.mockResolvedValueOnce([periodo] as never);
    render(await DashboardPage());

    expect(findMany.mock.calls[0]?.[0]).not.toHaveProperty('take');
    expect(screen.getByTestId('actions')).toHaveAttribute('data-can-edit', String(isPro));
    expect(screen.queryByText(/registros más con pro/i)).toBeNull();
    expect(screen.queryByRole('link', { name: /activar kmneto pro/i })).toBeNull();
  });

  it('without Pro and without records: shows what Pro includes and the activate button', async () => {
    accesoMock.mockResolvedValue(acceso(false));
    render(await DashboardPage());

    expect(screen.getByText(/historial completo/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /activar kmneto pro/i })).toHaveAttribute(
      'href',
      '/pro',
    );
    expect(screen.queryByText(/todavía no guardas/i)).toBeNull();
  });

  it('Pro without records keeps the usual empty state', async () => {
    accesoMock.mockResolvedValue(acceso(true));
    render(await DashboardPage());

    expect(screen.getByText(/todavía no guardas/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /activar kmneto pro/i })).toBeNull();
  });

  it('shows the platform of each saved jornada', async () => {
    accesoMock.mockResolvedValue(acceso(true));
    findMany.mockResolvedValueOnce([
      { ...periodo, id: 'p1', plataforma: 'INDRIVE' },
      { ...periodo, id: 'p2', plataforma: 'VARIAS' },
    ] as never);
    render(await DashboardPage());

    expect(screen.getByText('inDrive')).toBeInTheDocument();
    expect(screen.getByText('Varias')).toBeInTheDocument();
    expect(screen.queryByText('Sin plataforma')).toBeNull();
  });

  it('shows "Sin plataforma" for jornadas saved before the platform existed', async () => {
    accesoMock.mockResolvedValue(acceso(false));
    findMany.mockResolvedValueOnce([{ ...periodo, plataforma: null }] as never);
    render(await DashboardPage());

    expect(screen.getByText('Sin plataforma')).toBeInTheDocument();
  });

  it('brand logo stays inside the app (links to /dashboard, never /)', async () => {
    accesoMock.mockResolvedValue(acceso(false));
    render(await DashboardPage());

    const logo = screen.getByRole('link', { name: 'KmNeto' });
    expect(logo).toHaveAttribute('href', '/dashboard');
  });

  it('links to Mi carro from the header', async () => {
    accesoMock.mockResolvedValue(acceso(false));
    render(await DashboardPage());

    expect(screen.getByRole('link', { name: 'Mi carro' })).toHaveAttribute(
      'href',
      '/dashboard/mi-carro',
    );
  });
});
