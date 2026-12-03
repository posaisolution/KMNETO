import { describe, expect, it, vi, type Mock } from 'vitest';

import type { MercadoPagoClient } from '@/lib/mercadopago/client';

import { recuperarPagos } from './recuperar-pagos';
import type { UserUpdate } from './procesar-notificacion';
import { SYNC_MIN_INTERVAL_MS, sincronizarUsuario, type SyncUser } from './sincronizar';

const NOW = new Date('2026-12-02T12:00:00Z');
const GRACE = 3;

function makeUser(overrides: Partial<SyncUser> = {}): SyncUser {
  return {
    id: 'u1',
    mpPreapprovalId: 'pre-1',
    subscriptionStatus: 'pending',
    paidUntil: null,
    lastPaymentStatus: null,
    lastPaymentAt: null,
    cancelRequestedAt: null,
    ...overrides,
  };
}

function setup(
  userOverrides: Partial<SyncUser> | null,
  opts: { claim?: boolean; payment?: Record<string, unknown> } = {},
) {
  const h = {
    user: userOverrides === null ? null : makeUser(userOverrides),
    mp: {
      getPreapproval: vi.fn().mockResolvedValue({ id: 'pre-1', status: 'authorized' }),
      searchAuthorizedPayments: vi
        .fn()
        .mockResolvedValue(opts.payment ? [{ id: 'ap-1', date_created: '2026-12-02T11:00:00Z' }] : []),
      getAuthorizedPayment: vi
        .fn()
        .mockResolvedValue({ id: 'ap-1', preapproval_id: 'pre-1', payment: { id: 'pay-1' } }),
      getPayment: vi.fn().mockResolvedValue(opts.payment ?? {}),
    },
    claim: vi.fn().mockResolvedValue(opts.claim ?? true),
  } as {
    user: SyncUser | null;
    mp: Record<string, Mock<(...args: unknown[]) => unknown>>;
    claim: Mock<(userId: string, now: Date, minIntervalMs: number) => Promise<boolean>>;
  };

  const updateUser = async (_id: string, data: UserUpdate) => {
    if (h.user) h.user = { ...h.user, ...data };
  };
  const deps = {
    now: () => NOW,
    graceDays: GRACE,
    loadUser: async () => h.user,
    claimSync: h.claim,
    getPreapproval: (id: string) => h.mp.getPreapproval(id) as Promise<{ status: string }>,
    updateUser,
    recoverPayments: (preapprovalId: string, now: Date) =>
      recuperarPagos({
        preapprovalId,
        now,
        deps: {
          mp: h.mp as unknown as MercadoPagoClient,
          findUserByPreapprovalId: async () => h.user,
          findUserById: async () => h.user,
          updateUser,
        },
      }),
  };
  return { h, deps };
}

const run = (deps: ReturnType<typeof setup>['deps'], clientPreapprovalId?: string | null) =>
  sincronizarUsuario({ userId: 'u1', clientPreapprovalId, deps });

describe('sincronizarUsuario', () => {
  it('reports not_found when the user does not exist', async () => {
    const { deps } = setup(null);
    expect(await run(deps)).toEqual({ ok: false, reason: 'not_found' });
  });

  it('makes no Mercado Pago call when the user has no stored preapproval', async () => {
    const { h, deps } = setup({ mpPreapprovalId: null });
    const res = await run(deps);
    expect(res).toMatchObject({ ok: true, state: { isPro: false } });
    expect(h.mp.getPreapproval).not.toHaveBeenCalled();
    expect(h.mp.searchAuthorizedPayments).not.toHaveBeenCalled();
    expect(h.claim).not.toHaveBeenCalled();
  });

  it('rejects a client preapproval id that differs from the stored one, with no MP call', async () => {
    const { h, deps } = setup({});
    expect(await run(deps, 'foreign-id')).toEqual({ ok: false, reason: 'preapproval_mismatch' });
    expect(h.mp.getPreapproval).not.toHaveBeenCalled();
    expect(h.mp.searchAuthorizedPayments).not.toHaveBeenCalled();
  });

  it('rejects any client preapproval id when the user has none stored', async () => {
    const { h, deps } = setup({ mpPreapprovalId: null });
    expect(await run(deps, 'foreign-id')).toEqual({ ok: false, reason: 'preapproval_mismatch' });
    expect(h.mp.getPreapproval).not.toHaveBeenCalled();
  });

  it('accepts a client id equal to the stored one and only ever uses the stored id', async () => {
    const { h, deps } = setup({});
    const res = await run(deps, 'pre-1');
    expect(res.ok).toBe(true);
    expect(h.mp.getPreapproval).toHaveBeenCalledWith('pre-1');
    expect(h.mp.searchAuthorizedPayments).toHaveBeenCalledWith('pre-1');
  });

  it('syncs the status and extends paidUntil from the payment date on an approved payment', async () => {
    const { h, deps } = setup(
      {},
      { payment: { id: 'pay-1', status: 'approved', date_approved: '2026-12-02T11:30:00Z' } },
    );
    const res = await run(deps);
    expect(res).toMatchObject({
      ok: true,
      state: {
        isPro: true,
        subscriptionStatus: 'authorized',
        lastPaymentStatus: 'approved',
        paidUntil: '2027-01-02T11:30:00.000Z',
      },
    });
    expect(h.user?.paidUntil?.toISOString()).toBe('2027-01-02T11:30:00.000Z');
  });

  it.each(['rejected', 'pending', 'in_process'])(
    'does not extend paidUntil on a %s payment',
    async (status) => {
      const { h, deps } = setup(
        {},
        { payment: { id: 'pay-1', status, date_created: '2026-12-02T11:30:00Z' } },
      );
      const res = await run(deps);
      expect(res).toMatchObject({
        ok: true,
        state: { isPro: false, paidUntil: null, lastPaymentStatus: status },
      });
      expect(h.user?.paidUntil).toBeNull();
    },
  );

  it.each(['canceled', 'cancelled'])(
    'makes no MP call for a Pro user whose status is already %s',
    async (subscriptionStatus) => {
      const { h, deps } = setup({
        subscriptionStatus,
        paidUntil: new Date('2026-12-20T00:00:00Z'),
      });
      const res = await run(deps);
      expect(res).toMatchObject({ ok: true, state: { isPro: true } });
      expect(h.mp.getPreapproval).not.toHaveBeenCalled();
      expect(h.mp.searchAuthorizedPayments).not.toHaveBeenCalled();
      expect(h.claim).not.toHaveBeenCalled();
    },
  );

  it('syncs a Pro+authorized user (throttled) and records a cancellation made inside MP', async () => {
    const { h, deps } = setup({
      subscriptionStatus: 'authorized',
      paidUntil: new Date('2026-12-20T00:00:00Z'),
    });
    h.mp.getPreapproval.mockResolvedValue({ id: 'pre-1', status: 'cancelled' });
    const res = await run(deps);
    expect(h.claim).toHaveBeenCalledWith('u1', NOW, SYNC_MIN_INTERVAL_MS);
    expect(h.mp.getPreapproval).toHaveBeenCalledTimes(1);
    expect(h.user).toMatchObject({ subscriptionStatus: 'cancelled', cancelRequestedAt: NOW });
    expect(res).toMatchObject({ ok: true, state: { isPro: true, subscriptionStatus: 'cancelled' } });
  });

  it('does not call MP for a Pro+authorized user when the throttle claim is denied', async () => {
    const { h, deps } = setup(
      { subscriptionStatus: 'authorized', paidUntil: new Date('2026-12-20T00:00:00Z') },
      { claim: false },
    );
    await run(deps);
    expect(h.mp.getPreapproval).not.toHaveBeenCalled();
  });

  it('still syncs a Pro user whose subscription is pending', async () => {
    const { h, deps } = setup({
      subscriptionStatus: 'pending',
      paidUntil: new Date('2026-12-20T00:00:00Z'),
    });
    await run(deps);
    expect(h.mp.getPreapproval).toHaveBeenCalledTimes(1);
  });

  it('skips Mercado Pago when the throttle claim is denied and returns the current state', async () => {
    const { h, deps } = setup({}, { claim: false });
    const res = await run(deps);
    expect(res).toMatchObject({ ok: true, state: { isPro: false, subscriptionStatus: 'pending' } });
    expect(h.claim).toHaveBeenCalledWith('u1', NOW, SYNC_MIN_INTERVAL_MS);
    expect(h.mp.getPreapproval).not.toHaveBeenCalled();
    expect(h.mp.searchAuthorizedPayments).not.toHaveBeenCalled();
  });

  it('returns the current state with syncError when Mercado Pago fails, never throwing', async () => {
    const { h, deps } = setup({});
    h.mp.getPreapproval.mockRejectedValue(new Error('boom'));
    h.mp.searchAuthorizedPayments.mockRejectedValue(new Error('boom'));
    const res = await run(deps);
    expect(res).toMatchObject({
      ok: true,
      syncError: true,
      state: { isPro: false, subscriptionStatus: 'pending' },
    });
  });

  it('keeps the status sync when only payment recovery fails', async () => {
    const { h, deps } = setup({});
    h.mp.searchAuthorizedPayments.mockRejectedValue(new Error('boom'));
    const res = await run(deps);
    expect(res).toMatchObject({
      ok: true,
      syncError: true,
      state: { subscriptionStatus: 'authorized' },
    });
  });
});
