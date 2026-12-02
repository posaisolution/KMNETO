// @vitest-environment node
import { describe, expect, it, vi, type Mock } from 'vitest';

import {
  buildCandidateWhere,
  handleCronRequest,
  isCandidate,
  type CronDeps,
  type CronUser,
} from './cron-handler';

const SECRET = 'cron-secret';
const NOW = new Date('2026-12-01T12:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

function req(headers: Record<string, string> = { authorization: `Bearer ${SECRET}` }) {
  return new Request('https://app.test/api/cron/revisar-suscripciones', { headers });
}

function user(over: Partial<CronUser> & { id: string }): CronUser {
  return {
    mpPreapprovalId: `pre_${over.id}`,
    subscriptionStatus: 'authorized',
    paidUntil: new Date(NOW.getTime() + DAY),
    cancelRequestedAt: null,
    ...over,
  };
}

function makeDeps(users: CronUser[], over: Partial<CronDeps> = {}) {
  const deps = {
    secret: SECRET as string | undefined,
    now: () => NOW,
    clock: () => 0,
    findCandidates: vi.fn(async () => users),
    getPreapproval: vi.fn(async (id: string) => ({ id, status: 'authorized' })),
    updateUser: vi.fn(async () => {}),
    recoverPayments: vi.fn(async () => 0),
    ...over,
  };
  return deps as unknown as CronDeps & {
    findCandidates: Mock;
    getPreapproval: Mock;
    updateUser: Mock;
    recoverPayments: Mock;
  };
}

describe('handleCronRequest auth', () => {
  it.each([
    ['no header', {}],
    ['wrong secret', { authorization: 'Bearer nope' }],
    ['wrong scheme', { authorization: `Basic ${SECRET}` }],
    ['different length', { authorization: 'Bearer x' }],
  ])('returns 401 and does no work: %s', async (_n, headers) => {
    const deps = makeDeps([user({ id: 'a' })]);
    const res = await handleCronRequest(req(headers), deps);
    expect(res.status).toBe(401);
    expect(deps.findCandidates).not.toHaveBeenCalled();
    expect(deps.getPreapproval).not.toHaveBeenCalled();
  });

  it('returns 401 when CRON_SECRET is not configured, even with an empty bearer', async () => {
    for (const secret of [undefined, '']) {
      const deps = makeDeps([user({ id: 'a' })], { secret });
      const res = await handleCronRequest(req({ authorization: 'Bearer ' }), deps);
      expect(res.status).toBe(401);
      expect(deps.getPreapproval).not.toHaveBeenCalled();
    }
  });
});

describe('candidate selection', () => {
  it('where clause: preapproval set, not deleted, paidUntil null or within 3 days', () => {
    const where = JSON.stringify(buildCandidateWhere(NOW));
    expect(where).toContain(new Date(NOW.getTime() + 3 * DAY).toISOString());
    expect(where).toContain('"deletedAt":null');
    expect(where).toContain('"mpPreapprovalId":{"not":null}');
  });

  it('isCandidate: expiring in 2 days, expired and null paidUntil are in', () => {
    expect(isCandidate(user({ id: 'a', paidUntil: new Date(NOW.getTime() + 2 * DAY) }), NOW)).toBe(
      true,
    );
    expect(isCandidate(user({ id: 'b', paidUntil: new Date(NOW.getTime() - DAY) }), NOW)).toBe(true);
    expect(isCandidate(user({ id: 'c', paidUntil: null }), NOW)).toBe(true);
  });

  it('isCandidate: far-future paidUntil and no preapproval are out', () => {
    expect(isCandidate(user({ id: 'a', paidUntil: new Date(NOW.getTime() + 10 * DAY) }), NOW)).toBe(
      false,
    );
    expect(isCandidate(user({ id: 'b', mpPreapprovalId: null }), NOW)).toBe(false);
  });

  it('isCandidate: canceled and already expired is skipped; canceled but still paid is kept', () => {
    const past = new Date(NOW.getTime() - DAY);
    expect(isCandidate(user({ id: 'a', subscriptionStatus: 'canceled', paidUntil: past }), NOW)).toBe(
      false,
    );
    expect(
      isCandidate(user({ id: 'b', subscriptionStatus: 'cancelled', paidUntil: past }), NOW),
    ).toBe(false);
    expect(isCandidate(user({ id: 'c', subscriptionStatus: 'canceled' }), NOW)).toBe(true);
  });

  it('handler does not call MP for users that are not candidates', async () => {
    const past = new Date(NOW.getTime() - DAY);
    const deps = makeDeps([
      user({ id: 'keep' }),
      user({ id: 'skip', subscriptionStatus: 'canceled', paidUntil: past }),
    ]);
    const body = await (await handleCronRequest(req(), deps)).json();
    expect(deps.getPreapproval).toHaveBeenCalledTimes(1);
    expect(deps.getPreapproval).toHaveBeenCalledWith('pre_keep');
    expect(body.checked).toBe(1);
  });

  it('caps the batch via findCandidates limit', async () => {
    const deps = makeDeps([]);
    await handleCronRequest(req(), deps);
    expect(deps.findCandidates).toHaveBeenCalledWith(
      expect.objectContaining({ now: NOW, limit: 200 }),
    );
  });
});

describe('sync', () => {
  it('updates subscriptionStatus when MP reports a different one', async () => {
    const deps = makeDeps([user({ id: 'a', subscriptionStatus: 'pending' })]);
    const body = await (await handleCronRequest(req(), deps)).json();
    expect(deps.updateUser).toHaveBeenCalledWith('a', { subscriptionStatus: 'authorized' });
    expect(body.updated).toBe(1);
  });

  it('canceled status updates status only and never paidUntil', async () => {
    const deps = makeDeps([user({ id: 'a' })], {
      getPreapproval: vi.fn(async (id: string) => ({ id, status: 'canceled' })),
    });
    await handleCronRequest(req(), deps);
    const data = deps.updateUser.mock.calls[0][1] as Record<string, unknown>;
    expect(data.subscriptionStatus).toBe('canceled');
    expect(data).not.toHaveProperty('paidUntil');
  });

  it('one failing user does not abort the others and the response has no secrets', async () => {
    const deps = makeDeps([user({ id: 'a' }), user({ id: 'b', subscriptionStatus: 'pending' })], {
      getPreapproval: vi.fn(async (id: string) => {
        if (id === 'pre_a') throw new Error('boom token=SECRET');
        return { id, status: 'authorized' };
      }),
    });
    const res = await handleCronRequest(req(), deps);
    const text = await res.text();
    const body = JSON.parse(text);
    expect(res.status).toBe(200);
    expect(body).toMatchObject({ checked: 2, updated: 1, errors: 1 });
    expect(deps.updateUser).toHaveBeenCalledWith('b', { subscriptionStatus: 'authorized' });
    expect(text).not.toContain('SECRET');
  });

  it('counts a user as updated when payments were recovered', async () => {
    const deps = makeDeps([user({ id: 'a' })], { recoverPayments: vi.fn(async () => 1) });
    const body = await (await handleCronRequest(req(), deps)).json();
    expect(deps.recoverPayments).toHaveBeenCalledWith('pre_a', NOW);
    expect(body.updated).toBe(1);
  });

  it('a recovery failure counts as an error but keeps the status sync', async () => {
    const deps = makeDeps([user({ id: 'a', subscriptionStatus: 'pending' })], {
      recoverPayments: vi.fn(async () => {
        throw new Error('search down');
      }),
    });
    const body = await (await handleCronRequest(req(), deps)).json();
    expect(deps.updateUser).toHaveBeenCalled();
    expect(body.errors).toBe(1);
  });

  it('stops early near the time budget and reports remaining', async () => {
    let t = 0;
    const deps = makeDeps([user({ id: 'a' }), user({ id: 'b' }), user({ id: 'c' })], {
      clock: () => t,
      getPreapproval: vi.fn(async (id: string) => {
        t += 30_000;
        return { id, status: 'authorized' };
      }),
    });
    const body = await (await handleCronRequest(req(), deps)).json();
    expect(body.checked).toBe(2);
    expect(body.remaining).toBe(1);
  });
});

describe('handleCronRequest: access-lost notices', () => {
  it('runs the notifier once with now and reports how many were sent', async () => {
    const notify = vi.fn(async () => 2);
    const deps = makeDeps([], { avisarAccesoPerdido: notify });
    const body = await (await handleCronRequest(req(), deps)).json();
    expect(notify).toHaveBeenCalledWith(NOW);
    expect(body.avisos).toBe(2);
  });

  it('does not run the notifier for unauthorized requests', async () => {
    const notify = vi.fn(async () => 0);
    const deps = makeDeps([], { avisarAccesoPerdido: notify });
    await handleCronRequest(req({}), deps);
    expect(notify).not.toHaveBeenCalled();
  });

  it('a throwing notifier does not break the cron result', async () => {
    const deps = makeDeps([user({ id: 'a', subscriptionStatus: 'pending' })], {
      avisarAccesoPerdido: vi.fn(async () => {
        throw new Error('mailer down');
      }),
    });
    const res = await handleCronRequest(req(), deps);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.checked).toBe(1);
    expect(body.updated).toBe(1);
  });

  it('keeps the response shape unchanged without a notifier', async () => {
    const body = await (await handleCronRequest(req(), makeDeps([]))).json();
    expect(body).toEqual({ checked: 0, updated: 0, errors: 0 });
  });
});

