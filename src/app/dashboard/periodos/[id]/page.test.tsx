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
});
