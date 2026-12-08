import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/lib/prisma', () => ({
  prisma: { perfilCarro: { findUnique: vi.fn(), upsert: vi.fn() } },
}));

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

import { getPerfilCarro, savePerfilCarroAction } from './perfil-carro';

const input = {
  esRentado: true,
  rentaDia: 350,
  rentaSemana: 2100,
  rendimientoKmPorLitro: 12,
  precioLitro: 24.5,
  celularDia: 20,
  celularSemana: 120,
};

describe('getPerfilCarro', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns null without a session and reads nothing', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await getPerfilCarro()).toBeNull();
    expect(prisma.perfilCarro.findUnique).not.toHaveBeenCalled();
  });

  it('reads only the profile of the signed-in user', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    // The query uses `select`, so the database returns only the profile columns.
    vi.mocked(prisma.perfilCarro.findUnique).mockResolvedValue(input as never);

    expect(await getPerfilCarro()).toEqual(input);
    expect(prisma.perfilCarro.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'u1' } }),
    );
  });

  it('returns null when the user has no profile', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(prisma.perfilCarro.findUnique).mockResolvedValue(null);
    expect(await getPerfilCarro()).toBeNull();
  });

  it('returns null when the read fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(prisma.perfilCarro.findUnique).mockRejectedValue(new Error('db down'));
    expect(await getPerfilCarro()).toBeNull();
  });
});

describe('savePerfilCarroAction', () => {
  beforeEach(() => vi.clearAllMocks());

  it('rejects an anonymous caller and writes nothing', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await savePerfilCarroAction(input)).toEqual({ ok: false, reason: 'auth' });
    expect(prisma.perfilCarro.upsert).not.toHaveBeenCalled();
  });

  it('rejects invalid input and writes nothing', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    expect(await savePerfilCarroAction({ ...input, rentaDia: -5 })).toEqual({
      ok: false,
      reason: 'invalid',
    });
    expect(prisma.perfilCarro.upsert).not.toHaveBeenCalled();
  });

  it('upserts by the session userId, ignoring any userId in the input, and is not Pro-gated', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    const malicious = { ...input, userId: 'other' } as never;

    expect(await savePerfilCarroAction(malicious)).toEqual({ ok: true });
    expect(prisma.perfilCarro.upsert).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      create: { userId: 'u1', ...input },
      update: input,
    });
  });

  it('stores omitted optional fields as null', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    await savePerfilCarroAction({ esRentado: false });

    const nulls = {
      esRentado: false,
      rentaDia: null,
      rentaSemana: null,
      rendimientoKmPorLitro: null,
      precioLitro: null,
      celularDia: null,
      celularSemana: null,
    };
    expect(prisma.perfilCarro.upsert).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      create: { userId: 'u1', ...nulls },
      update: nulls,
    });
  });

  it('returns "error" when the write fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(prisma.perfilCarro.upsert).mockRejectedValue(new Error('db down'));
    expect(await savePerfilCarroAction(input)).toEqual({ ok: false, reason: 'error' });
  });
});
