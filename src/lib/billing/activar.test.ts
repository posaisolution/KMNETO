import { describe, expect, it, vi } from 'vitest';

import { cancelarSuscripcion, iniciarSuscripcion } from './activar';
import type { MpPreapproval } from '@/lib/mercadopago/client';

const baseUser = {
  id: 'user_1',
  email: 'a@b.com',
  mpPreapprovalId: null as string | null,
};

function makeDeps(overrides: { trialDays?: number } = {}) {
  return {
    mp: {
      createPreapproval: vi.fn(async (): Promise<MpPreapproval> => ({
        id: 'pre_new',
        init_point: 'https://mp/new',
        status: 'pending',
      })),
      getPreapproval: vi.fn(async (): Promise<MpPreapproval> => ({
        id: 'pre_old',
        init_point: 'https://mp/old',
        status: 'pending',
      })),
      cancelPreapproval: vi.fn(async (): Promise<MpPreapproval> => ({ id: 'pre_old', status: 'cancelled' })),
    },
    saveSubscription: vi.fn<(id: string, data: unknown) => Promise<void>>(async () => undefined),
    markCancelRequested: vi.fn<(id: string, data: unknown) => Promise<void>>(async () => undefined),
    trialDays: 0,
    ...overrides,
  };
}

describe('iniciarSuscripcion', () => {
  it('creates a preapproval and saves id + status without touching paidUntil', async () => {
    const deps = makeDeps();
    const result = await iniciarSuscripcion({ user: baseUser, deps });

    expect(result).toEqual({ kind: 'redirect', url: 'https://mp/new' });
    expect(deps.mp.createPreapproval).toHaveBeenCalledWith({
      externalReference: 'user_1',
      payerEmail: 'a@b.com',
      trialDays: 0,
    });
    expect(deps.saveSubscription).toHaveBeenCalledWith('user_1', {
      mpPreapprovalId: 'pre_new',
      subscriptionStatus: 'pending',
    });
  });

  it('passes trialDays through to MP', async () => {
    const deps = makeDeps({ trialDays: 7 });
    await iniciarSuscripcion({ user: baseUser, deps });
    expect(deps.mp.createPreapproval).toHaveBeenCalledWith(
      expect.objectContaining({ trialDays: 7 }),
    );
  });

  it('reuses a pending preapproval without creating another', async () => {
    const deps = makeDeps();
    const result = await iniciarSuscripcion({
      user: { ...baseUser, mpPreapprovalId: 'pre_old' },
      deps,
    });
    expect(result).toEqual({ kind: 'redirect', url: 'https://mp/old' });
    expect(deps.mp.getPreapproval).toHaveBeenCalledWith('pre_old');
    expect(deps.mp.createPreapproval).not.toHaveBeenCalled();
  });

  it('does not create when already authorized', async () => {
    const deps = makeDeps();
    deps.mp.getPreapproval.mockResolvedValue({ id: 'pre_old', status: 'authorized' });
    const result = await iniciarSuscripcion({
      user: { ...baseUser, mpPreapprovalId: 'pre_old' },
      deps,
    });
    expect(result).toEqual({ kind: 'already-active', status: 'authorized' });
    expect(deps.mp.createPreapproval).not.toHaveBeenCalled();
  });

  it.each(['canceled', 'cancelled'])('recreates after %s', async (status) => {
    const deps = makeDeps();
    deps.mp.getPreapproval.mockResolvedValue({ id: 'pre_old', status });
    const result = await iniciarSuscripcion({
      user: { ...baseUser, mpPreapprovalId: 'pre_old' },
      deps,
    });
    expect(result).toEqual({ kind: 'redirect', url: 'https://mp/new' });
    expect(deps.saveSubscription).toHaveBeenCalledWith('user_1', {
      mpPreapprovalId: 'pre_new',
      subscriptionStatus: 'pending',
    });
  });

  it('returns error and saves nothing when MP fails', async () => {
    const deps = makeDeps();
    deps.mp.createPreapproval.mockRejectedValue(new Error('boom'));
    const result = await iniciarSuscripcion({ user: baseUser, deps });
    expect(result).toEqual({ kind: 'error' });
    expect(deps.saveSubscription).not.toHaveBeenCalled();
  });

  it('returns error for an unknown existing status instead of creating a duplicate', async () => {
    const deps = makeDeps();
    deps.mp.getPreapproval.mockResolvedValue({ id: 'pre_old', status: 'paused' });
    const result = await iniciarSuscripcion({
      user: { ...baseUser, mpPreapprovalId: 'pre_old' },
      deps,
    });
    expect(result).toEqual({ kind: 'error' });
    expect(deps.mp.createPreapproval).not.toHaveBeenCalled();
  });
});

describe('cancelarSuscripcion', () => {
  it('cancels in MP and records cancelRequestedAt without touching paidUntil', async () => {
    const deps = makeDeps();
    const now = new Date('2026-12-01T10:00:00Z');
    const result = await cancelarSuscripcion({
      user: { ...baseUser, mpPreapprovalId: 'pre_old' },
      deps,
      now,
    });
    expect(result).toEqual({ kind: 'canceled' });
    expect(deps.mp.cancelPreapproval).toHaveBeenCalledWith('pre_old');
    expect(deps.markCancelRequested).toHaveBeenCalledWith('user_1', {
      subscriptionStatus: 'cancelled',
      cancelRequestedAt: now,
    });
    expect(JSON.stringify(deps.markCancelRequested.mock.calls)).not.toContain('paidUntil');
  });

  it('records the cancellation when the PUT fails but MP already reports it cancelled', async () => {
    const deps = makeDeps();
    deps.mp.cancelPreapproval.mockRejectedValue(new Error('boom'));
    deps.mp.getPreapproval.mockResolvedValue({ id: 'pre_old', status: 'cancelled' });
    const now = new Date('2026-12-01T10:00:00Z');
    const result = await cancelarSuscripcion({
      user: { ...baseUser, mpPreapprovalId: 'pre_old' },
      deps,
      now,
    });
    expect(result).toEqual({ kind: 'canceled' });
    expect(deps.mp.getPreapproval).toHaveBeenCalledWith('pre_old');
    expect(deps.markCancelRequested).toHaveBeenCalledWith('user_1', {
      subscriptionStatus: 'cancelled',
      cancelRequestedAt: now,
    });
  });

  it('returns error when the PUT fails and MP is not cancelled', async () => {
    const deps = makeDeps();
    deps.mp.cancelPreapproval.mockRejectedValue(new Error('boom'));
    deps.mp.getPreapproval.mockResolvedValue({ id: 'pre_old', status: 'authorized' });
    const result = await cancelarSuscripcion({
      user: { ...baseUser, mpPreapprovalId: 'pre_old' },
      deps,
      now: new Date(),
    });
    expect(result).toEqual({ kind: 'error' });
    expect(deps.markCancelRequested).not.toHaveBeenCalled();
  });

  it('returns error when the PUT and the follow-up read both fail', async () => {
    const deps = makeDeps();
    deps.mp.cancelPreapproval.mockRejectedValue(new Error('boom'));
    deps.mp.getPreapproval.mockRejectedValue(new Error('boom2'));
    const result = await cancelarSuscripcion({
      user: { ...baseUser, mpPreapprovalId: 'pre_old' },
      deps,
      now: new Date(),
    });
    expect(result).toEqual({ kind: 'error' });
    expect(deps.markCancelRequested).not.toHaveBeenCalled();
  });

  it('returns error without saving when there is no subscription', async () => {
    const deps = makeDeps();
    const result = await cancelarSuscripcion({ user: baseUser, deps, now: new Date() });
    expect(result).toEqual({ kind: 'error' });
    expect(deps.mp.cancelPreapproval).not.toHaveBeenCalled();
  });

  it('returns error without saving when MP fails', async () => {
    const deps = makeDeps();
    deps.mp.cancelPreapproval.mockRejectedValue(new Error('boom'));
    const result = await cancelarSuscripcion({
      user: { ...baseUser, mpPreapprovalId: 'pre_old' },
      deps,
      now: new Date(),
    });
    expect(result).toEqual({ kind: 'error' });
    expect(deps.markCancelRequested).not.toHaveBeenCalled();
  });
});
