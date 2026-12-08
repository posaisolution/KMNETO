import { beforeEach, describe, expect, it, vi } from 'vitest';

import EditarPeriodoPage from './page';
import { auth } from '@/lib/auth';
import { getAccesoPro } from '@/lib/billing/acceso-usuario';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/billing/acceso-usuario', () => ({ getAccesoPro: vi.fn() }));
vi.mock('@/app/calculadora/calculadora-client', () => ({ default: () => null }));
vi.mock('@/lib/prisma', () => ({
  prisma: { periodo: { findFirst: vi.fn(async () => null) } },
}));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT:${to}`);
  }),
  notFound: vi.fn(() => {
    throw new Error('NOT_FOUND');
  }),
}));

const load = () => EditarPeriodoPage({ params: Promise.resolve({ id: 'p1' }) });

describe('EditarPeriodoPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
  });

  it('sends non-Pro users to the plan screen before reading the record', async () => {
    vi.mocked(getAccesoPro).mockResolvedValue({ isPro: false } as never);

    await expect(load()).rejects.toThrow('REDIRECT:/pro');
    expect(prisma.periodo.findFirst).not.toHaveBeenCalled();
  });

  it('reads only the signed-in driver record for Pro', async () => {
    vi.mocked(getAccesoPro).mockResolvedValue({ isPro: true } as never);

    await expect(load()).rejects.toThrow('NOT_FOUND');
    expect(prisma.periodo.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'p1', userId: 'u1', deletedAt: null } }),
    );
  });

  it.each(['DIDI', null] as const)('prefills the saved platform (%s)', async (plataforma) => {
    vi.mocked(getAccesoPro).mockResolvedValue({ isPro: true } as never);
    vi.mocked(prisma.periodo.findFirst).mockResolvedValueOnce({
      id: 'p1',
      tipo: 'dia',
      fechaInicio: new Date('2026-12-01T12:00:00.000Z'),
      plataforma,
      viajes: 10,
      horasConectado: null,
      km: 100,
      ingresoPlataforma: 900,
      propinasYEfectivo: null,
      rentaPeriodo: null,
      celularRecargasPeriodo: null,
      gastoRealGasolina: 100,
      rendimientoKmPorLitro: null,
      precioLitro: null,
      otrosGastosPeriodo: null,
      imprevistosModo: 'reales',
      imprevistos: [],
    } as never);

    const element = (await load()) as { props: { initialPlataforma?: string | null } };

    expect(element.props.initialPlataforma).toBe(plataforma);
  });
});
