import { describe, expect, it } from 'vitest';

import { estadoConfirmacion } from './confirmacion';

const base = { isPro: false, subscriptionStatus: null, lastPaymentStatus: null };

describe('estadoConfirmacion', () => {
  it('is active only when the server says isPro', () => {
    expect(estadoConfirmacion({ ...base, isPro: true })).toBe('active');
  });

  it('is active even if the last payment looks pending when isPro is true', () => {
    expect(
      estadoConfirmacion({
        isPro: true,
        subscriptionStatus: 'authorized',
        lastPaymentStatus: 'in_process',
      }),
    ).toBe('active');
  });

  it('keeps confirming with no subscription data yet', () => {
    expect(estadoConfirmacion(base)).toBe('confirming');
  });

  it('keeps confirming for an authorized subscription without a payment yet', () => {
    expect(
      estadoConfirmacion({ ...base, subscriptionStatus: 'authorized' }),
    ).toBe('confirming');
  });

  it.each(['pending', 'in_process'])(
    'is pending-cash when the subscription exists and the payment is %s',
    (lastPaymentStatus) => {
      expect(
        estadoConfirmacion({
          isPro: false,
          subscriptionStatus: 'authorized',
          lastPaymentStatus,
        }),
      ).toBe('pending-cash');
    },
  );

  it('does not treat a pending payment without a subscription as pending-cash', () => {
    expect(estadoConfirmacion({ ...base, lastPaymentStatus: 'pending' })).toBe(
      'confirming',
    );
  });

  it('never activates from an approved payment alone', () => {
    expect(
      estadoConfirmacion({
        isPro: false,
        subscriptionStatus: 'authorized',
        lastPaymentStatus: 'approved',
      }),
    ).toBe('confirming');
  });
});
