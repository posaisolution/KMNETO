// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import { procesarNotificacion, type ProcesarDeps, type ProcesarUser } from './procesar-notificacion';

const NOW = new Date('2026-03-10T12:00:00.000Z');

function makeUser(overrides: Partial<ProcesarUser> = {}): ProcesarUser {
  return {
    id: 'user-1',
    paidUntil: null,
    cancelRequestedAt: null,
    lastPaymentAt: null,
    ...overrides,
  };
}

function makeDeps(user: ProcesarUser | null = makeUser()) {
  const updates: Array<{ userId: string; data: Record<string, unknown> }> = [];
  const deps = {
    mp: {
      getPreapproval: vi.fn(),
      getAuthorizedPayment: vi.fn(),
      getPayment: vi.fn(),
    },
    findUserByPreapprovalId: vi.fn(async (id: string) => (id === 'pre-1' ? user : null)),
    findUserById: vi.fn(async (id: string) => (id === 'user-1' ? user : null)),
    updateUser: vi.fn(async (userId: string, data: Record<string, unknown>) => {
      updates.push({ userId, data });
    }),
  };
  return { deps: deps as unknown as ProcesarDeps & typeof deps, updates };
}

const run = (
  deps: ProcesarDeps,
  type: string,
  resourceId = 'res-1',
) => procesarNotificacion({ type, resourceId, deps, now: NOW });

describe('procesarNotificacion: subscription_preapproval', () => {
  it('stores the status reported by MP as-is', async () => {
    const { deps, updates } = makeDeps();
    deps.mp.getPreapproval.mockResolvedValue({ id: 'pre-1', status: 'authorized' });

    const result = await run(deps, 'subscription_preapproval', 'pre-1');

    expect(result).toBe('ok');
    expect(updates).toEqual([{ userId: 'user-1', data: { subscriptionStatus: 'authorized' } }]);
  });

  it('falls back to external_reference to find the user', async () => {
    const { deps, updates } = makeDeps();
    deps.mp.getPreapproval.mockResolvedValue({
      id: 'pre-unknown',
      status: 'pending',
      external_reference: 'user-1',
    });

    await run(deps, 'subscription_preapproval', 'pre-unknown');

    expect(updates[0]?.userId).toBe('user-1');
  });

  it('canceled sets status and cancelRequestedAt but never paidUntil', async () => {
    const paidUntil = new Date('2026-04-01T00:00:00.000Z');
    const { deps, updates } = makeDeps(makeUser({ paidUntil }));
    deps.mp.getPreapproval.mockResolvedValue({ id: 'pre-1', status: 'canceled' });

    await run(deps, 'subscription_preapproval', 'pre-1');

    expect(updates).toEqual([
      { userId: 'user-1', data: { subscriptionStatus: 'canceled', cancelRequestedAt: NOW } },
    ]);
    expect(updates[0]?.data).not.toHaveProperty('paidUntil');
  });

  it('cancelled (double l) is also handled and keeps an existing cancelRequestedAt', async () => {
    const earlier = new Date('2026-03-01T00:00:00.000Z');
    const { deps, updates } = makeDeps(makeUser({ cancelRequestedAt: earlier }));
    deps.mp.getPreapproval.mockResolvedValue({ id: 'pre-1', status: 'cancelled' });

    await run(deps, 'subscription_preapproval', 'pre-1');

    expect(updates).toEqual([{ userId: 'user-1', data: { subscriptionStatus: 'cancelled' } }]);
  });

  it('returns unresolved when the user cannot be found', async () => {
    const { deps, updates } = makeDeps(null);
    deps.mp.getPreapproval.mockResolvedValue({ id: 'pre-x', status: 'authorized' });

    expect(await run(deps, 'subscription_preapproval', 'pre-x')).toBe('unresolved');
    expect(updates).toEqual([]);
  });
});

describe('procesarNotificacion: payment', () => {
  it('approved payment extends paidUntil to payment date + 1 month', async () => {
    const { deps, updates } = makeDeps();
    deps.mp.getPayment.mockResolvedValue({
      id: 555,
      status: 'approved',
      external_reference: 'user-1',
      date_approved: '2026-03-05T10:00:00.000Z',
      date_created: '2026-03-05T09:59:00.000Z',
    });

    const result = await run(deps, 'payment', '555');

    expect(result).toBe('ok');
    expect(updates).toEqual([
      {
        userId: 'user-1',
        data: {
          lastPaymentStatus: 'approved',
          lastPaymentAt: new Date('2026-03-05T10:00:00.000Z'),
          paidUntil: new Date('2026-04-05T10:00:00.000Z'),
        },
      },
    ]);
  });

  it('falls back to date_created when date_approved is missing, never to now', async () => {
    const { deps, updates } = makeDeps();
    deps.mp.getPayment.mockResolvedValue({
      id: 556,
      status: 'approved',
      external_reference: 'user-1',
      date_created: '2026-02-01T08:00:00.000Z',
    });

    await run(deps, 'payment', '556');

    expect(updates[0]?.data.paidUntil).toEqual(new Date('2026-03-01T08:00:00.000Z'));
  });

  it('resolves the user through the preapproval id when present', async () => {
    const { deps, updates } = makeDeps();
    deps.mp.getPayment.mockResolvedValue({
      id: 557,
      status: 'approved',
      preapproval_id: 'pre-1',
      date_approved: '2026-03-05T10:00:00.000Z',
    });

    await run(deps, 'payment', '557');

    expect(updates[0]?.userId).toBe('user-1');
  });

  it.each(['rejected', 'pending', 'in_process', 'cancelled', 'refunded'])(
    '%s payment records the outcome and does not extend',
    async (status) => {
      const { deps, updates } = makeDeps();
      deps.mp.getPayment.mockResolvedValue({
        id: 600,
        status,
        external_reference: 'user-1',
        date_created: '2026-03-05T10:00:00.000Z',
      });

      await run(deps, 'payment', '600');

      expect(updates).toHaveLength(1);
      expect(updates[0]?.data.lastPaymentStatus).toBe(status);
      expect(updates[0]?.data).not.toHaveProperty('paidUntil');
    },
  );

  it('a late replay of an old approved payment never shortens paidUntil', async () => {
    const paidUntil = new Date('2026-05-05T10:00:00.000Z');
    const { deps, updates } = makeDeps(
      makeUser({ paidUntil, lastPaymentAt: new Date('2026-04-05T10:00:00.000Z') }),
    );
    deps.mp.getPayment.mockResolvedValue({
      id: 555,
      status: 'approved',
      external_reference: 'user-1',
      date_approved: '2026-03-05T10:00:00.000Z',
    });

    await run(deps, 'payment', '555');

    for (const u of updates) {
      expect(u.data.paidUntil === undefined || u.data.paidUntil === paidUntil).toBe(true);
      expect(u.data.paidUntil).not.toEqual(new Date('2026-04-05T10:00:00.000Z'));
    }
  });

  it('never trusts the payload: the API status decides', async () => {
    const { deps, updates } = makeDeps();
    deps.mp.getPayment.mockResolvedValue({
      id: 700,
      status: 'rejected',
      external_reference: 'user-1',
      date_created: '2026-03-05T10:00:00.000Z',
    });

    // The notification only carries type + id; there is no way to inject a status.
    await run(deps, 'payment', '700');

    expect(updates[0]?.data).not.toHaveProperty('paidUntil');
    expect(updates[0]?.data.lastPaymentStatus).toBe('rejected');
  });

  it('returns unresolved when the user cannot be resolved, changing nothing', async () => {
    const { deps, updates } = makeDeps(makeUser());
    deps.mp.getPayment.mockResolvedValue({
      id: 800,
      status: 'approved',
      external_reference: 'someone-else',
      date_approved: '2026-03-05T10:00:00.000Z',
    });

    expect(await run(deps, 'payment', '800')).toBe('unresolved');
    expect(updates).toEqual([]);
  });

  it('throws when an approved payment has no usable date', async () => {
    const { deps, updates } = makeDeps();
    deps.mp.getPayment.mockResolvedValue({
      id: 900,
      status: 'approved',
      external_reference: 'user-1',
    });

    await expect(run(deps, 'payment', '900')).rejects.toThrow();
    expect(updates).toEqual([]);
  });
});

describe('procesarNotificacion: subscription_authorized_payment', () => {
  it('fetches the referenced payment and extends only when it is approved', async () => {
    const { deps, updates } = makeDeps();
    deps.mp.getAuthorizedPayment.mockResolvedValue({
      id: 42,
      preapproval_id: 'pre-1',
      status: 'processed',
      payment: { id: 777, status: 'approved' },
    });
    deps.mp.getPayment.mockResolvedValue({
      id: 777,
      status: 'approved',
      date_approved: '2026-03-08T00:00:00.000Z',
    });

    const result = await run(deps, 'subscription_authorized_payment', '42');

    expect(result).toBe('ok');
    expect(deps.mp.getPayment).toHaveBeenCalledWith('777');
    expect(updates).toEqual([
      {
        userId: 'user-1',
        data: {
          lastPaymentStatus: 'approved',
          lastPaymentAt: new Date('2026-03-08T00:00:00.000Z'),
          paidUntil: new Date('2026-04-08T00:00:00.000Z'),
        },
      },
    ]);
  });

  it('uses the payment API status over the one embedded in the authorized payment', async () => {
    const { deps, updates } = makeDeps();
    deps.mp.getAuthorizedPayment.mockResolvedValue({
      id: 43,
      preapproval_id: 'pre-1',
      payment: { id: 778, status: 'approved' },
    });
    deps.mp.getPayment.mockResolvedValue({
      id: 778,
      status: 'rejected',
      date_created: '2026-03-08T00:00:00.000Z',
    });

    await run(deps, 'subscription_authorized_payment', '43');

    expect(updates[0]?.data.lastPaymentStatus).toBe('rejected');
    expect(updates[0]?.data).not.toHaveProperty('paidUntil');
  });

  it('without a payment reference, a non-approved status does not extend', async () => {
    const { deps, updates } = makeDeps();
    deps.mp.getAuthorizedPayment.mockResolvedValue({
      id: 44,
      preapproval_id: 'pre-1',
      status: 'scheduled',
      date_created: '2026-03-08T00:00:00.000Z',
    });

    await run(deps, 'subscription_authorized_payment', '44');

    expect(deps.mp.getPayment).not.toHaveBeenCalled();
    expect(updates[0]?.data.lastPaymentStatus).toBe('scheduled');
    expect(updates[0]?.data).not.toHaveProperty('paidUntil');
  });

  it('returns unresolved when the preapproval has no matching user', async () => {
    const { deps, updates } = makeDeps();
    deps.mp.getAuthorizedPayment.mockResolvedValue({ id: 45, preapproval_id: 'pre-zzz' });

    expect(await run(deps, 'subscription_authorized_payment', '45')).toBe('unresolved');
    expect(updates).toEqual([]);
  });
});

describe('procesarNotificacion: other', () => {
  it('ignores unknown types without calling MP', async () => {
    const { deps, updates } = makeDeps();

    expect(await run(deps, 'plan')).toBe('ignored');
    expect(deps.mp.getPayment).not.toHaveBeenCalled();
    expect(updates).toEqual([]);
  });
});

describe('procesarNotificacion: payment-failed notice', () => {
  const failed = (over: Record<string, unknown> = {}) => ({
    id: 777,
    status: 'rejected',
    external_reference: 'user-1',
    date_created: '2026-03-09T10:00:00.000Z',
    ...over,
  });

  function withNotify(user: ProcesarUser = makeUser()) {
    const made = makeDeps(user);
    const notify = vi.fn(async () => {});
    (made.deps as ProcesarDeps).notifyPaymentFailed = notify;
    return { ...made, notify };
  }

  it('notifies once with a key based on the payment id when the payment failed', async () => {
    const { deps, notify } = withNotify();
    deps.mp.getPayment.mockResolvedValue(failed());

    const result = await run(deps, 'payment', '777');

    expect(result).toBe('ok');
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ id: 'user-1' }), 'payment-failed:777');
  });

  it('also notifies for a failed authorized payment without a payment reference', async () => {
    const { deps, notify } = withNotify();
    deps.mp.getAuthorizedPayment.mockResolvedValue(
      failed({ id: 9, preapproval_id: 'pre-1', status: 'rejected' }),
    );

    await run(deps, 'subscription_authorized_payment', '9');

    expect(notify).toHaveBeenCalledWith(expect.anything(), 'payment-failed:9');
  });

  it.each(['approved', 'pending', 'in_process', 'cancelled', 'refunded'])(
    'does not notify for status %s',
    async (status) => {
      const { deps, notify } = withNotify();
      deps.mp.getPayment.mockResolvedValue(failed({ status, date_approved: '2026-03-09T10:00:00.000Z' }));
      await run(deps, 'payment', '777');
      expect(notify).not.toHaveBeenCalled();
    },
  );

  it('does not notify for a stale replay older than lastPaymentAt', async () => {
    const { deps, notify } = withNotify(
      makeUser({ lastPaymentAt: new Date('2026-03-09T12:00:00.000Z') }),
    );
    deps.mp.getPayment.mockResolvedValue(failed());
    await run(deps, 'payment', '777');
    expect(notify).not.toHaveBeenCalled();
  });

  it('a throwing notifier does not change the result or the stored state', async () => {
    const { deps, updates, notify } = withNotify();
    notify.mockRejectedValue(new Error('mailer down'));
    deps.mp.getPayment.mockResolvedValue(failed());

    await expect(run(deps, 'payment', '777')).resolves.toBe('ok');
    expect(updates).toHaveLength(1);
  });

  it('works without a notifier configured', async () => {
    const { deps } = makeDeps();
    deps.mp.getPayment.mockResolvedValue(failed());
    await expect(run(deps, 'payment', '777')).resolves.toBe('ok');
  });
});
