import { describe, expect, it } from 'vitest';

import { avisoPlan, estadoPlan, type PlanUser } from './plan';

const NOW = new Date('2026-12-10T12:00:00Z');
const GRACE = 3;
const future = new Date('2026-12-20T00:00:00Z');
const longPast = new Date('2026-11-01T00:00:00Z');

function user(overrides: Partial<PlanUser> = {}): PlanUser {
  return {
    paidUntil: null,
    subscriptionStatus: null,
    lastPaymentStatus: null,
    cancelRequestedAt: null,
    ...overrides,
  };
}

describe('avisoPlan', () => {
  it('shows nothing to free users who never paid', () => {
    expect(avisoPlan(user(), NOW, GRACE)).toBeNull();
  });

  it('shows nothing for a healthy Pro user', () => {
    expect(
      avisoPlan(
        user({
          paidUntil: future,
          subscriptionStatus: 'authorized',
          lastPaymentStatus: 'approved',
        }),
        NOW,
        GRACE,
      ),
    ).toBeNull();
  });

  it.each(['rejected', 'recycling'])(
    'payment-failed for %s while the user still has access',
    (lastPaymentStatus) => {
      expect(
        avisoPlan(
          user({ paidUntil: future, subscriptionStatus: 'authorized', lastPaymentStatus }),
          NOW,
          GRACE,
        ),
      ).toBe('payment-failed');
    },
  );

  it('payment-failed without access when the subscription is not canceled', () => {
    expect(
      avisoPlan(
        user({
          paidUntil: longPast,
          subscriptionStatus: 'authorized',
          lastPaymentStatus: 'rejected',
        }),
        NOW,
        GRACE,
      ),
    ).toBe('payment-failed');
  });

  it('no payment-failed when access is gone and the subscription is canceled; falls to access-lost', () => {
    expect(
      avisoPlan(
        user({
          paidUntil: longPast,
          subscriptionStatus: 'canceled',
          lastPaymentStatus: 'rejected',
        }),
        NOW,
        GRACE,
      ),
    ).toBe('access-lost');
  });

  it('access-lost when paidUntil existed and Pro is gone', () => {
    expect(
      avisoPlan(
        user({ paidUntil: longPast, subscriptionStatus: 'canceled' }),
        NOW,
        GRACE,
      ),
    ).toBe('access-lost');
  });

  it('grace window still counts as access (no access-lost)', () => {
    const pastButInGrace = new Date('2026-12-08T00:00:00Z');
    expect(
      avisoPlan(user({ paidUntil: pastButInGrace }), NOW, GRACE),
    ).toBeNull();
  });

  it('ignores unrelated payment statuses', () => {
    expect(
      avisoPlan(user({ paidUntil: future, lastPaymentStatus: 'pending' }), NOW, GRACE),
    ).toBeNull();
  });
});

describe('estadoPlan', () => {
  it('free for users without paidUntil or with expired access', () => {
    expect(estadoPlan(user(), NOW, GRACE)).toBe('free');
    expect(estadoPlan(user({ paidUntil: longPast }), NOW, GRACE)).toBe('free');
  });

  it('pro for active access', () => {
    expect(
      estadoPlan(user({ paidUntil: future, subscriptionStatus: 'authorized' }), NOW, GRACE),
    ).toBe('pro');
  });

  it('pro-canceled when access remains but cancel was requested', () => {
    expect(
      estadoPlan(
        user({
          paidUntil: future,
          subscriptionStatus: 'canceled',
          cancelRequestedAt: new Date('2026-12-05T00:00:00Z'),
        }),
        NOW,
        GRACE,
      ),
    ).toBe('pro-canceled');
  });
});
