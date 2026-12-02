// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import {
  avisarAccesoPerdido,
  avisarPagoFallido,
  claveAccesoPerdido,
  clavePagoFallido,
  type AvisosDeps,
} from './avisos';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date('2026-12-01T12:00:00Z');
const GRACE = 3;

function makeDeps(over: Partial<AvisosDeps> = {}) {
  return {
    sendPaymentFailed: vi.fn(async () => {}),
    sendAccessLost: vi.fn(async () => {}),
    markNotice: vi.fn(async () => {}),
    ...over,
  };
}

describe('notice keys', () => {
  it('uses the payment id when present', () => {
    expect(clavePagoFallido({ paymentId: '123', status: 'rejected', date: null })).toBe(
      'payment-failed:123',
    );
  });

  it('falls back to status + date when there is no payment id', () => {
    const date = new Date('2026-11-30T10:00:00Z');
    expect(clavePagoFallido({ paymentId: null, status: 'rejected', date })).toBe(
      `payment-failed:rejected:${date.toISOString()}`,
    );
  });

  it('builds the access-lost key from paidUntil ISO', () => {
    const paidUntil = new Date('2026-11-01T00:00:00Z');
    expect(claveAccesoPerdido(paidUntil)).toBe(`access-lost:${paidUntil.toISOString()}`);
  });
});

describe('avisarPagoFallido', () => {
  it('sends once and stores the key', async () => {
    const deps = makeDeps();
    const sent = await avisarPagoFallido(
      { id: 'u1', email: 'a@b.mx', lastBillingNotice: null },
      'payment-failed:1',
      deps,
    );
    expect(sent).toBe(true);
    expect(deps.sendPaymentFailed).toHaveBeenCalledWith('a@b.mx');
    expect(deps.markNotice).toHaveBeenCalledWith('u1', 'payment-failed:1');
  });

  it('sends once for the same failure replayed twice, again for a new failure', async () => {
    let stored: string | null = null;
    const deps = makeDeps({
      markNotice: vi.fn(async (_id: string, key: string) => {
        stored = key;
      }),
    });
    const run = (key: string) =>
      avisarPagoFallido({ id: 'u1', email: 'a@b.mx', lastBillingNotice: stored }, key, deps);

    await run('payment-failed:1');
    await run('payment-failed:1');
    expect(deps.sendPaymentFailed).toHaveBeenCalledTimes(1);

    await run('payment-failed:2');
    expect(deps.sendPaymentFailed).toHaveBeenCalledTimes(2);
  });

  it.each([null, undefined, '', '   ', 'not-an-email'])('never sends to email %s', async (email) => {
    const deps = makeDeps();
    const sent = await avisarPagoFallido({ id: 'u1', email, lastBillingNotice: null }, 'k', deps);
    expect(sent).toBe(false);
    expect(deps.sendPaymentFailed).not.toHaveBeenCalled();
    expect(deps.markNotice).not.toHaveBeenCalled();
  });

  it('does not send for deleted users', async () => {
    const deps = makeDeps();
    const sent = await avisarPagoFallido(
      { id: 'u1', email: 'a@b.mx', lastBillingNotice: null, deletedAt: new Date() },
      'k',
      deps,
    );
    expect(sent).toBe(false);
    expect(deps.sendPaymentFailed).not.toHaveBeenCalled();
  });

  it('swallows a throwing mailer and does not store the key', async () => {
    const deps = makeDeps({
      sendPaymentFailed: vi.fn(async () => {
        throw new Error('resend down');
      }),
    });
    const sent = await avisarPagoFallido(
      { id: 'u1', email: 'a@b.mx', lastBillingNotice: null },
      'k',
      deps,
    );
    expect(sent).toBe(false);
    expect(deps.markNotice).not.toHaveBeenCalled();
  });

  it('swallows a throwing markNotice', async () => {
    const deps = makeDeps({
      markNotice: vi.fn(async () => {
        throw new Error('db down');
      }),
    });
    await expect(
      avisarPagoFallido({ id: 'u1', email: 'a@b.mx', lastBillingNotice: null }, 'k', deps),
    ).resolves.toBe(true);
  });
});

describe('avisarAccesoPerdido', () => {
  const expired = new Date(NOW.getTime() - (GRACE + 1) * DAY);
  const base = { id: 'u1', email: 'a@b.mx', lastBillingNotice: null, deletedAt: null };

  it('sends once per paidUntil', async () => {
    let stored: string | null = null;
    const deps = makeDeps({
      markNotice: vi.fn(async (_id: string, key: string) => {
        stored = key;
      }),
    });
    const run = (paidUntil: Date, now = NOW) =>
      avisarAccesoPerdido({ ...base, paidUntil, lastBillingNotice: stored }, now, GRACE, deps);

    expect(await run(expired)).toBe(true);
    expect(await run(expired)).toBe(false);
    expect(deps.sendAccessLost).toHaveBeenCalledTimes(1);
    expect(deps.markNotice).toHaveBeenCalledWith('u1', claveAccesoPerdido(expired));

    // paid again and lost again later: a new paidUntil means a new notice
    const secondExpiry = new Date(expired.getTime() + 60 * DAY);
    expect(await run(secondExpiry, new Date(secondExpiry.getTime() + 10 * DAY))).toBe(true);
    expect(deps.sendAccessLost).toHaveBeenCalledTimes(2);
  });

  it('never emails users who never paid', async () => {
    const deps = makeDeps();
    expect(await avisarAccesoPerdido({ ...base, paidUntil: null }, NOW, GRACE, deps)).toBe(false);
    expect(deps.sendAccessLost).not.toHaveBeenCalled();
  });

  it('does not email users who still have Pro (grace included)', async () => {
    const deps = makeDeps();
    const inGrace = new Date(NOW.getTime() - 2 * DAY);
    expect(await avisarAccesoPerdido({ ...base, paidUntil: inGrace }, NOW, GRACE, deps)).toBe(false);
    expect(deps.sendAccessLost).not.toHaveBeenCalled();
  });

  it('skips deleted users and missing emails', async () => {
    const deps = makeDeps();
    await avisarAccesoPerdido({ ...base, paidUntil: expired, deletedAt: new Date() }, NOW, GRACE, deps);
    await avisarAccesoPerdido({ ...base, paidUntil: expired, email: null }, NOW, GRACE, deps);
    expect(deps.sendAccessLost).not.toHaveBeenCalled();
  });

  it('swallows a throwing mailer and does not store the key', async () => {
    const deps = makeDeps({
      sendAccessLost: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    expect(await avisarAccesoPerdido({ ...base, paidUntil: expired }, NOW, GRACE, deps)).toBe(false);
    expect(deps.markNotice).not.toHaveBeenCalled();
  });
});
