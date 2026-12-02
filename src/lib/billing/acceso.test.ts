import { describe, expect, it } from 'vitest';

import {
  calcularPaidUntil,
  extenderPaidUntil,
  tienePro,
} from './acceso';

const utc = (y: number, m: number, d: number, h = 0, min = 0, s = 0) =>
  new Date(Date.UTC(y, m - 1, d, h, min, s));

describe('tienePro', () => {
  const paidUntil = utc(2026, 12, 10, 12, 0, 0);

  it('is true while now is before paidUntil', () => {
    expect(tienePro({ paidUntil }, utc(2026, 12, 5), 3)).toBe(true);
  });

  it('is true exactly at paidUntil', () => {
    expect(tienePro({ paidUntil }, paidUntil, 3)).toBe(true);
  });

  it('is true inside the grace window (paidUntil + 2 days, grace 3)', () => {
    expect(tienePro({ paidUntil }, utc(2026, 12, 12, 12), 3)).toBe(true);
  });

  it('is true exactly at the end of grace (paidUntil + 3 days)', () => {
    expect(tienePro({ paidUntil }, utc(2026, 12, 13, 12), 3)).toBe(true);
  });

  it('is false one millisecond past grace', () => {
    const now = new Date(utc(2026, 12, 13, 12).getTime() + 1);
    expect(tienePro({ paidUntil }, now, 3)).toBe(false);
  });

  it('is false past grace', () => {
    expect(tienePro({ paidUntil }, utc(2026, 12, 20), 3)).toBe(false);
  });

  it('is false right after paidUntil when grace is 0', () => {
    const now = new Date(paidUntil.getTime() + 1);
    expect(tienePro({ paidUntil }, now, 0)).toBe(false);
  });

  it('is false when paidUntil is null', () => {
    expect(tienePro({ paidUntil: null }, utc(2026, 12, 1), 3)).toBe(false);
  });

  it('keeps access until paidUntil after a cancel request', () => {
    // Cancelling does not touch paidUntil, so access follows the same rule.
    const user = { paidUntil, cancelRequestedAt: utc(2026, 12, 2) };
    expect(tienePro(user, utc(2026, 12, 9), 0)).toBe(true);
    expect(tienePro(user, utc(2026, 12, 11), 0)).toBe(false);
  });
});

describe('calcularPaidUntil', () => {
  it('adds one calendar month', () => {
    expect(calcularPaidUntil(utc(2026, 3, 15, 10, 30, 0)).toISOString()).toBe(
      '2026-04-15T10:30:00.000Z',
    );
  });

  it('clamps Jan 31 to Feb 28 in a non-leap year', () => {
    expect(calcularPaidUntil(utc(2026, 1, 31, 8)).toISOString()).toBe(
      '2026-02-28T08:00:00.000Z',
    );
  });

  it('clamps Jan 31 to Feb 29 in a leap year', () => {
    expect(calcularPaidUntil(utc(2028, 1, 31, 8)).toISOString()).toBe(
      '2028-02-29T08:00:00.000Z',
    );
  });

  it('clamps Mar 31 to Apr 30', () => {
    expect(calcularPaidUntil(utc(2026, 3, 31)).toISOString()).toBe(
      '2026-04-30T00:00:00.000Z',
    );
  });

  it('rolls over the year (Dec 15 -> Jan 15)', () => {
    expect(calcularPaidUntil(utc(2026, 12, 15)).toISOString()).toBe(
      '2027-01-15T00:00:00.000Z',
    );
  });

  it('does not mutate its input', () => {
    const input = utc(2026, 1, 31);
    calcularPaidUntil(input);
    expect(input.toISOString()).toBe('2026-01-31T00:00:00.000Z');
  });
});

describe('extenderPaidUntil', () => {
  const pago = utc(2026, 5, 10);

  it('extends from null when approved', () => {
    const r = extenderPaidUntil(null, pago, 'approved');
    expect(r?.toISOString()).toBe('2026-06-10T00:00:00.000Z');
  });

  it('never shortens an existing later paidUntil', () => {
    const current = utc(2026, 8, 1);
    const r = extenderPaidUntil(current, pago, 'approved');
    expect(r?.toISOString()).toBe('2026-08-01T00:00:00.000Z');
  });

  it('extends when the calculated date is later than the current one', () => {
    const current = utc(2026, 5, 20);
    const r = extenderPaidUntil(current, pago, 'approved');
    expect(r?.toISOString()).toBe('2026-06-10T00:00:00.000Z');
  });

  it.each(['rejected', 'pending', 'in_process', 'cancelled', 'refunded', ''])(
    'does not extend for status "%s" (returns current unchanged)',
    (status) => {
      const current = utc(2026, 5, 20);
      expect(extenderPaidUntil(current, pago, status)?.toISOString()).toBe(
        '2026-05-20T00:00:00.000Z',
      );
      expect(extenderPaidUntil(null, pago, status)).toBeNull();
    },
  );
});
