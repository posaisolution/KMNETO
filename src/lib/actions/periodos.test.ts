import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/billing/acceso-usuario', () => ({ requirePro: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    periodo: { create: vi.fn(), updateMany: vi.fn(async () => ({ count: 1 })) },
    $transaction: vi.fn(),
  },
}));

import { auth } from '@/lib/auth';
import { requirePro } from '@/lib/billing/acceso-usuario';
import type { SavePeriodoInput } from '@/lib/periodo-schema';
import { prisma } from '@/lib/prisma';

import { deletePeriodoAction, savePeriodoAction, updatePeriodoAction } from './periodos';

const input: SavePeriodoInput = {
  tipo: 'dia',
  fechaInicio: '2026-12-01T12:00:00.000Z',
  viajes: 10,
  km: 100,
  ingresoPlataforma: 900,
};

const actions = [
  ['savePeriodoAction', () => savePeriodoAction(input)],
  ['updatePeriodoAction', () => updatePeriodoAction('p1', input)],
] as const;

describe.each(actions)('%s Pro guard', (_name, run) => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
  });

  it.each(['auth', 'pro'] as const)('rejects with "%s" and writes nothing', async (reason) => {
    vi.mocked(requirePro).mockResolvedValue({ ok: false, reason });

    expect(await run()).toEqual({ ok: false, reason });
    expect(prisma.periodo.create).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('writes for a Pro user', async () => {
    vi.mocked(requirePro).mockResolvedValue({ ok: true, userId: 'u1' });

    expect(await run()).toEqual({ ok: true });
  });

  it('returns "error" when the plan cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(requirePro).mockRejectedValue(new Error('db down'));

    expect(await run()).toEqual({ ok: false, reason: 'error' });
    expect(prisma.periodo.create).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe('platform persistence', () => {
  const tx = {
    periodo: { findFirst: vi.fn(), update: vi.fn() },
    imprevisto: { deleteMany: vi.fn() },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(requirePro).mockResolvedValue({ ok: true, userId: 'u1' });
    tx.periodo.findFirst.mockResolvedValue({ id: 'p1' });
    vi.mocked(prisma.$transaction).mockImplementation((async (fn: (t: typeof tx) => unknown) =>
      fn(tx)) as never);
  });

  it('creates the jornada with the chosen platform', async () => {
    expect(await savePeriodoAction({ ...input, plataforma: 'DIDI' })).toEqual({ ok: true });
    expect(prisma.periodo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'u1', plataforma: 'DIDI' }),
      }),
    );
  });

  it('stores null when no platform is chosen', async () => {
    await savePeriodoAction(input);
    expect(prisma.periodo.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ plataforma: null }) }),
    );
  });

  it('rejects an unknown platform without writing', async () => {
    const result = await savePeriodoAction({ ...input, plataforma: 'RAPPI' as never });
    expect(result).toEqual({ ok: false, reason: 'invalid' });
    expect(prisma.periodo.create).not.toHaveBeenCalled();
  });

  it('updates and can clear the platform', async () => {
    await updatePeriodoAction('p1', { ...input, plataforma: 'UBER' });
    expect(tx.periodo.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ plataforma: 'UBER' }) }),
    );

    await updatePeriodoAction('p1', { ...input, plataforma: null });
    expect(tx.periodo.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ plataforma: null }) }),
    );
  });
});

describe('deletePeriodoAction', () => {
  it('stays available without Pro and filters by userId', async () => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);

    expect(await deletePeriodoAction('p1')).toEqual({ ok: true });
    expect(requirePro).not.toHaveBeenCalled();
    expect(prisma.periodo.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'p1', userId: 'u1', deletedAt: null } }),
    );
  });
});
