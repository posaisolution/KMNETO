import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';

import MetricasPage from './page';
import { auth } from '@/lib/auth';
import { getAccesoPro } from '@/lib/billing/acceso-usuario';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/billing/acceso-usuario', () => ({ getAccesoPro: vi.fn() }));
vi.mock('@/lib/prisma', () => ({
  prisma: { periodo: { findMany: vi.fn(async () => []) } },
}));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT:${to}`);
  }),
}));

const authMock = vi.mocked(auth);
const accesoMock = vi.mocked(getAccesoPro);
const findMany = vi.mocked(prisma.periodo.findMany);

function acceso(isPro: boolean) {
  return { isPro, paidUntil: null, status: null, inGrace: false };
}

describe('MetricasPage gating', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.mockResolvedValue({ user: { id: 'u1' } } as never);
  });

  it('shows the lock and never queries metrics for non-Pro users', async () => {
    accesoMock.mockResolvedValue(acceso(false));
    render(await MetricasPage());

    expect(findMany).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: /activar kmneto pro/i })).toHaveAttribute(
      'href',
      '/pro',
    );
  });

  it('queries metrics for Pro users', async () => {
    accesoMock.mockResolvedValue(acceso(true));
    render(await MetricasPage());

    // Two queries now: the selected range, and the history window that feeds the
    // weekly chart and the previous-period comparison.
    expect(findMany).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('link', { name: /activar kmneto pro/i })).toBeNull();
  });

  it('redirects to login without a session', async () => {
    authMock.mockResolvedValue(null as never);
    await expect(MetricasPage()).rejects.toThrow('REDIRECT:/login?next=%2Fdashboard%2Fmetricas');
    expect(findMany).not.toHaveBeenCalled();
  });

  it('brand logo links to /dashboard, never /', async () => {
    accesoMock.mockResolvedValue(acceso(true));
    const { container } = render(await MetricasPage());

    expect(container.querySelector('a[href="/"]')).toBeNull();
    expect(screen.getByRole('link', { name: 'KmNeto' })).toHaveAttribute('href', '/dashboard');
  });
});

function fila(overrides: Record<string, unknown>) {
  return {
    id: 'p',
    tipo: 'dia',
    fechaInicio: new Date('2026-12-01T12:00:00Z'),
    plataforma: null,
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
    imprevistosModo: 'reales',
    imprevistos: [],
    ...overrides,
  };
}

const seccion = () =>
  screen
    .getByRole('heading', { name: '¿Qué app te deja más?' })
    .closest('section') as HTMLElement;

describe('MetricasPage — ¿Qué app te deja más?', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.mockResolvedValue({ user: { id: 'u1' } } as never);
    accesoMock.mockResolvedValue(acceso(true));
  });

  it('compares platforms from summed totals and highlights the best per hour', async () => {
    // UBER: neto 900 - 200 = 700 in 8 h, 10 trips, 100 km -> $87.50/h, $70.00/trip, $7.00/km
    // DIDI: neto 600 - 200 = 400 in 8 h, 8 trips, 80 km -> $50.00/h, $50.00/trip, $5.00/km
    findMany.mockResolvedValueOnce([
      fila({ id: 'a', plataforma: 'UBER' }),
      fila({ id: 'b', plataforma: 'DIDI', ingresoPlataforma: 600, viajes: 8, km: 80 }),
      fila({ id: 'c', plataforma: 'VARIAS', ingresoPlataforma: 5000 }),
      fila({ id: 'd', plataforma: null, ingresoPlataforma: 5000 }),
    ] as never);
    render(await MetricasPage());

    const uber = within(seccion()).getByText('Uber').closest('li') as HTMLElement;
    const didi = within(seccion()).getByText('DiDi').closest('li') as HTMLElement;

    expect(within(uber).getByText('$87.50')).toBeInTheDocument();
    expect(within(uber).getByText('$70.00')).toBeInTheDocument();
    expect(within(uber).getByText('$7.00')).toBeInTheDocument();
    expect(within(uber).getByText('Mejor por hora')).toBeInTheDocument();
    expect(within(didi).getAllByText('$50.00')).toHaveLength(2); // per hour and per trip
    expect(within(didi).getByText('$5.00')).toBeInTheDocument();
    expect(within(didi).queryByText('Mejor por hora')).toBeNull();
    expect(within(seccion()).queryByText('Varias')).toBeNull();
    expect(within(seccion()).getByText(/«Varias» no entra/)).toBeInTheDocument();
  });

  it.each([
    ['only one platform has data', [fila({ plataforma: 'UBER' }), fila({ plataforma: 'UBER' })]],
    ['only Varias and no platform', [fila({ plataforma: 'VARIAS' }), fila({ plataforma: null })]],
  ])('shows the empty message when %s', async (_caso, filas) => {
    findMany.mockResolvedValueOnce(filas as never);
    render(await MetricasPage());

    expect(
      within(seccion()).getByText('Registra jornadas de al menos dos apps para compararlas'),
    ).toBeInTheDocument();
    expect(within(seccion()).queryByText('Mejor por hora')).toBeNull();
  });

  it('does not render the section without saved jornadas', async () => {
    render(await MetricasPage());

    expect(screen.queryByRole('heading', { name: '¿Qué app te deja más?' })).toBeNull();
  });
});

describe('MetricasPage — Reto semanal sin margen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.mockResolvedValue({ user: { id: 'u1' } } as never);
    accesoMock.mockResolvedValue(acceso(true));
  });

  it('explains the challenge and links to the costliest jornada of the window, scoped to the user', async () => {
    // ingreso 900; costos 1500, 2000 y 1200 -> netos -600, -1100 y -300; la más cara es "b"
    findMany.mockResolvedValueOnce([
      fila({ id: 'a', gastoRealGasolina: 1500 }),
      fila({ id: 'b', gastoRealGasolina: 2000 }),
      fila({ id: 'c', gastoRealGasolina: 1200 }),
    ] as never);
    render(await MetricasPage());

    expect(screen.getByText(/no llegas a la meta/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /jornada donde más gastaste/i })).toHaveAttribute(
      'href',
      '/dashboard/periodos/b',
    );
    expect(findMany.mock.calls[0][0]).toMatchObject({ where: { userId: 'u1' } });
  });
});

describe('MetricasPage — historial y exportar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.mockResolvedValue({ user: { id: 'u1' } } as never);
    accesoMock.mockResolvedValue(acceso(true));
  });

  const props = (p?: string) => ({ searchParams: Promise.resolve(p === undefined ? {} : { p }) });

  it('free users see only the lock: no selector, export link or queries', async () => {
    accesoMock.mockResolvedValue(acceso(false));
    render(await MetricasPage(props('mes')));

    expect(findMany).not.toHaveBeenCalled();
    expect(screen.queryByRole('link', { name: /exportar a excel/i })).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'Periodo' })).toBeNull();
  });

  it('renders the period selector with the default 7d active', async () => {
    render(await MetricasPage(props()));

    const nav = screen.getByRole('navigation', { name: 'Periodo' });
    expect(within(nav).getByRole('link', { name: '7 días' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Este mes' })).toHaveAttribute(
      'href',
      '/dashboard/metricas?p=mes',
    );
    expect(within(nav).getByRole('link', { name: 'Mes pasado' })).toHaveAttribute(
      'href',
      '/dashboard/metricas?p=mes-anterior',
    );
    expect(within(nav).getByRole('link', { name: '3 meses' })).toHaveAttribute(
      'href',
      '/dashboard/metricas?p=3m',
    );
  });

  it('falls back to 7d for an invalid period', async () => {
    render(await MetricasPage(props('xyz')));

    const nav = screen.getByRole('navigation', { name: 'Periodo' });
    expect(within(nav).getByRole('link', { name: '7 días' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('marks the selected period and points the export link at it', async () => {
    render(await MetricasPage(props('3m')));

    const nav = screen.getByRole('navigation', { name: 'Periodo' });
    expect(within(nav).getByRole('link', { name: '3 meses' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Exportar a Excel (CSV)' })).toHaveAttribute(
      'href',
      '/dashboard/metricas/exportar?p=3m',
    );
  });

  it('filters the selected range by userId and bounds the query', async () => {
    render(await MetricasPage(props('mes-anterior')));

    const wheres = findMany.mock.calls.map(
      (call) => (call[0] as { where: Record<string, unknown>; take?: number }).where,
    );
    expect(wheres.length).toBeGreaterThanOrEqual(1);
    for (const where of wheres) {
      expect(where).toMatchObject({ userId: 'u1', tipo: 'dia', deletedAt: null });
    }
    expect(wheres[0].fechaInicio).toBeDefined();
    expect(
      findMany.mock.calls.every((call) => (call[0] as { take?: number }).take !== 60),
    ).toBe(true);
  });

  it('shows the weekly chart and a comparison with the previous period', async () => {
    const ahora = new Date();
    const hace = (dias: number) =>
      new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - dias, 12);
    // Net per jornada: 900 - 200 = 700 (current) and 400 - 200 = 200 (previous 7 days).
    const actual = fila({ id: 'a', fechaInicio: hace(1) });
    const previa = fila({ id: 'b', fechaInicio: hace(8), ingresoPlataforma: 400 });
    findMany.mockResolvedValueOnce([actual] as never);
    findMany.mockResolvedValueOnce([actual, previa] as never);
    render(await MetricasPage(props('7d')));

    expect(screen.getByRole('img', { name: /neto por semana/i })).toBeInTheDocument();
    // (700 - 200) / 200 = +250 %
    expect(screen.getByText(/\+250\s?%/)).toBeInTheDocument();
    expect(screen.getByText(/vs\. los 7 días anteriores/)).toBeInTheDocument();
  });

  it('hides the comparison when the previous period has no net to compare', async () => {
    const ahora = new Date();
    const actual = fila({
      id: 'a',
      fechaInicio: new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - 1, 12),
    });
    findMany.mockResolvedValueOnce([actual] as never);
    findMany.mockResolvedValueOnce([actual] as never);
    render(await MetricasPage(props('7d')));

    expect(screen.queryByText(/vs\. los 7 días anteriores/)).toBeNull();
  });
});
