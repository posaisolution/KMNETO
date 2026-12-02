import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: {} }));

import { calcularAccesoPro, requireProCore } from './acceso-usuario';

const NOW = new Date('2026-06-15T12:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

describe('calcularAccesoPro', () => {
  it('is Pro while paidUntil is in the future', () => {
    const r = calcularAccesoPro(
      { paidUntil: new Date(NOW.getTime() + 5 * DAY), subscriptionStatus: 'authorized' },
      NOW,
      3,
    );
    expect(r).toMatchObject({ isPro: true, inGrace: false, status: 'authorized' });
  });

  it('is Pro inside the grace window and flags inGrace', () => {
    const r = calcularAccesoPro(
      { paidUntil: new Date(NOW.getTime() - 2 * DAY), subscriptionStatus: 'authorized' },
      NOW,
      3,
    );
    expect(r.isPro).toBe(true);
    expect(r.inGrace).toBe(true);
  });

  it('is not Pro past the grace window', () => {
    const r = calcularAccesoPro(
      { paidUntil: new Date(NOW.getTime() - 4 * DAY), subscriptionStatus: 'authorized' },
      NOW,
      3,
    );
    expect(r).toMatchObject({ isPro: false, inGrace: false });
  });

  it('is not Pro with null paidUntil', () => {
    const r = calcularAccesoPro({ paidUntil: null, subscriptionStatus: null }, NOW, 3);
    expect(r).toEqual({ isPro: false, paidUntil: null, status: null, inGrace: false });
  });

  it('keeps Pro when canceled but paidUntil is still in the future', () => {
    const r = calcularAccesoPro(
      { paidUntil: new Date(NOW.getTime() + 10 * DAY), subscriptionStatus: 'canceled' },
      NOW,
      3,
    );
    expect(r).toMatchObject({ isPro: true, status: 'canceled' });
  });
});

describe('requireProCore', () => {
  const futuro = new Date(NOW.getTime() + 5 * DAY);

  it('returns auth when there is no session', async () => {
    const load = vi.fn();
    const r = await requireProCore({ getUserId: async () => null, load, now: () => NOW, graceDays: 3 });
    expect(r).toEqual({ ok: false, reason: 'auth' });
    expect(load).not.toHaveBeenCalled();
  });

  it('returns pro when the user is not Pro', async () => {
    const r = await requireProCore({
      getUserId: async () => 'u1',
      load: async () => ({ paidUntil: null, subscriptionStatus: null }),
      now: () => NOW,
      graceDays: 3,
    });
    expect(r).toEqual({ ok: false, reason: 'pro' });
  });

  it('returns pro when the user row no longer exists', async () => {
    const r = await requireProCore({
      getUserId: async () => 'u1',
      load: async () => null,
      now: () => NOW,
      graceDays: 3,
    });
    expect(r).toEqual({ ok: false, reason: 'pro' });
  });

  it('returns ok with userId for a Pro user, reading the DB for that id', async () => {
    const load = vi.fn(async () => ({ paidUntil: futuro, subscriptionStatus: 'authorized' }));
    const r = await requireProCore({ getUserId: async () => 'u1', load, now: () => NOW, graceDays: 3 });
    expect(r).toEqual({ ok: true, userId: 'u1' });
    expect(load).toHaveBeenCalledWith('u1');
  });
});
