import { describe, expect, it } from 'vitest';

import { compararNeto, parsePeriodo, rangoDePeriodo } from './historial-metricas';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

describe('parsePeriodo', () => {
  it('accepts the four valid values', () => {
    expect(parsePeriodo('7d')).toBe('7d');
    expect(parsePeriodo('mes')).toBe('mes');
    expect(parsePeriodo('mes-anterior')).toBe('mes-anterior');
    expect(parsePeriodo('3m')).toBe('3m');
  });

  it('falls back to 7d for anything else', () => {
    expect(parsePeriodo(undefined)).toBe('7d');
    expect(parsePeriodo('')).toBe('7d');
    expect(parsePeriodo('año')).toBe('7d');
    expect(parsePeriodo(['mes', '3m'])).toBe('7d');
  });
});

describe('rangoDePeriodo', () => {
  // Wednesday 2026-12-16 15:30 local time.
  const ahora = new Date(2026, 11, 16, 15, 30);

  it('7d: today plus the 6 previous days; previous = the 7 days before', () => {
    const { actual, previo } = rangoDePeriodo('7d', ahora);
    expect(actual.desde).toEqual(d(2026, 12, 10));
    expect(actual.hasta).toEqual(d(2026, 12, 17));
    expect(previo.desde).toEqual(d(2026, 12, 3));
    expect(previo.hasta).toEqual(d(2026, 12, 10));
  });

  it('mes: month to date; previous = same number of elapsed days of the previous month', () => {
    const { actual, previo } = rangoDePeriodo('mes', ahora);
    expect(actual.desde).toEqual(d(2026, 12, 1));
    expect(actual.hasta).toEqual(d(2026, 12, 17));
    // 16 elapsed days -> Nov 1 .. Nov 16 inclusive.
    expect(previo.desde).toEqual(d(2026, 11, 1));
    expect(previo.hasta).toEqual(d(2026, 11, 17));
  });

  it('mes: previous range never spills past the end of a shorter month', () => {
    // March 31 elapsed = 31 days, February 2026 has 28.
    const { previo } = rangoDePeriodo('mes', d(2026, 3, 31));
    expect(previo.desde).toEqual(d(2026, 2, 1));
    expect(previo.hasta).toEqual(d(2026, 3, 1));
  });

  it('mes-anterior: the full previous month against the full month before', () => {
    const { actual, previo } = rangoDePeriodo('mes-anterior', ahora);
    expect(actual.desde).toEqual(d(2026, 11, 1));
    expect(actual.hasta).toEqual(d(2026, 12, 1));
    expect(previo.desde).toEqual(d(2026, 10, 1));
    expect(previo.hasta).toEqual(d(2026, 11, 1));
  });

  it('mes-anterior crosses the year boundary', () => {
    const { actual, previo } = rangoDePeriodo('mes-anterior', d(2027, 1, 10));
    expect(actual.desde).toEqual(d(2026, 12, 1));
    expect(actual.hasta).toEqual(d(2027, 1, 1));
    expect(previo.desde).toEqual(d(2026, 11, 1));
    expect(previo.hasta).toEqual(d(2026, 12, 1));
  });

  it('3m: today plus the 89 previous days; previous = the 90 days before', () => {
    const { actual, previo } = rangoDePeriodo('3m', ahora);
    expect(actual.desde).toEqual(d(2026, 9, 18));
    expect(actual.hasta).toEqual(d(2026, 12, 17));
    expect(previo.desde).toEqual(d(2026, 6, 20));
    expect(previo.hasta).toEqual(d(2026, 9, 18));
  });
});

describe('compararNeto', () => {
  it('returns the percent change against the previous period', () => {
    expect(compararNeto(1120, 1000)).toBeCloseTo(12, 10);
    expect(compararNeto(500, 1000)).toBeCloseTo(-50, 10);
  });

  it('is null when the previous period is zero or missing', () => {
    expect(compararNeto(100, 0)).toBeNull();
    expect(compararNeto(100, null)).toBeNull();
    expect(compararNeto(100, undefined)).toBeNull();
  });

  it('is null for non-finite inputs, never NaN or Infinity', () => {
    expect(compararNeto(Number.NaN, 100)).toBeNull();
    expect(compararNeto(100, Number.POSITIVE_INFINITY)).toBeNull();
  });

  it('keeps the direction when the previous net was negative', () => {
    // From -100 to -50 is an improvement of 50%.
    expect(compararNeto(-50, -100)).toBeCloseTo(50, 10);
    // From -100 to 100 improves by 200%.
    expect(compararNeto(100, -100)).toBeCloseTo(200, 10);
  });
});
