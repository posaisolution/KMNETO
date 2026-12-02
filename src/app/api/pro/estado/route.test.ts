import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GET } from './route';
import { auth } from '@/lib/auth';
import { getPlanUsuario } from '@/lib/billing/acceso-usuario';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/billing/acceso-usuario', () => ({ getPlanUsuario: vi.fn() }));

describe('GET /api/pro/estado', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 without a session and never reads billing', async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    const res = await GET();
    expect(res.status).toBe(401);
    expect(getPlanUsuario).not.toHaveBeenCalled();
  });

  it('returns only the allowed fields, from the database, uncached', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    const paidUntil = new Date('2026-12-31T00:00:00Z');
    vi.mocked(getPlanUsuario).mockResolvedValue({
      isPro: true,
      paidUntil,
      status: 'authorized',
      inGrace: false,
      lastPaymentStatus: 'approved',
      cancelRequestedAt: null,
    });

    const res = await GET();

    expect(getPlanUsuario).toHaveBeenCalledWith('u1');
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(await res.json()).toEqual({
      isPro: true,
      subscriptionStatus: 'authorized',
      lastPaymentStatus: 'approved',
      paidUntil: paidUntil.toISOString(),
    });
  });

  it('serializes a missing paidUntil as null', async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: 'u1' } } as never);
    vi.mocked(getPlanUsuario).mockResolvedValue({
      isPro: false,
      paidUntil: null,
      status: null,
      inGrace: false,
      lastPaymentStatus: null,
      cancelRequestedAt: null,
    });
    const body = await (await GET()).json();
    expect(body).toEqual({
      isPro: false,
      subscriptionStatus: null,
      lastPaymentStatus: null,
      paidUntil: null,
    });
  });
});
