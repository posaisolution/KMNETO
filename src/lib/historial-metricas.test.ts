import { describe, expect, it } from 'vitest';

import {
  compararNeto,
  netoPorSemana,
  parsePeriodo,
  rangoDePeriodo,
  SEMANAS_GRAFICA,
} from './historial-metricas';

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

describe('netoPorSemana', () => {
  // Wednesday 2026-12-16; its Monday is 2026-12-14.
  const ahora = new Date(2026, 11, 16, 15, 30);

  it('returns 8 Monday-start weeks, oldest first, ending on the current week', () => {
    const semanas = netoPorSemana([], ahora);
    expect(semanas).toHaveLength(SEMANAS_GRAFICA);
    expect(semanas[SEMANAS_GRAFICA - 1].inicio).toEqual(d(2026, 12, 14));
    expect(semanas[0].inicio).toEqual(d(2026, 10, 26));
    for (const semana of semanas) {
      expect(semana.inicio.getDay()).toBe(1);
    }
  });

  it('zero-fills weeks without records and flags them as empty', () => {
    const semanas = netoPorSemana([], ahora);
    expect(semanas.every((s) => s.neto === 0 && s.jornadas === 0)).toBe(true);
  });

  it('sums net per week; Sunday belongs to the week that started the Monday before', () => {
    const semanas = netoPorSemana(
      [
        { fecha: d(2026, 12, 14), neto: 100.5 }, // Monday, current week
        { fecha: new Date(2026, 11, 16, 23, 59), neto: 50 }, // Wednesday, current week
        { fecha: d(2026, 12, 13), neto: -30 }, // Sunday, previous week
        { fecha: d(2026, 12, 7), neto: 10 }, // Monday, previous week
      ],
      ahora,
    );
    const actual = semanas[SEMANAS_GRAFICA - 1];
    const previa = semanas[SEMANAS_GRAFICA - 2];
    expect(actual.neto).toBeCloseTo(150.5, 10);
    expect(actual.jornadas).toBe(2);
    expect(previa.neto).toBeCloseTo(-20, 10);
    expect(previa.jornadas).toBe(2);
  });

  it('ignores records older than the window and records after the current week', () => {
    const semanas = netoPorSemana(
      [
        { fecha: d(2026, 10, 25), neto: 999 }, // Sunday before the first week
        { fecha: d(2026, 12, 21), neto: 999 }, // next Monday
      ],
      ahora,
    );
    expect(semanas.every((s) => s.neto === 0)).toBe(true);
  });
});
