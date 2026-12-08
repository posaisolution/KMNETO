import { describe, expect, it } from 'vitest';

import { compararPlataformas, type RegistroPlataforma } from './plataformas';

function registro(overrides: Partial<RegistroPlataforma>): RegistroPlataforma {
  return { plataforma: 'UBER', neto: 0, viajes: 0, km: 0, horas: null, ...overrides };
}

describe('compararPlataformas', () => {
  it('uses summed totals per platform, not an average of per-jornada ratios', () => {
    // UBER: neto 300 + 100 = 400, horas 5 + 3 = 8 -> 50/h (average of ratios would be 46.67)
    // UBER: viajes 10 + 6 = 16 -> 25/viaje; km 100 + 50 = 150 -> 400/150 per km
    // DIDI: neto 450, horas 6 -> 75/h; viajes 15 -> 30/viaje; km 90 -> 5/km
    const comparacion = compararPlataformas([
      registro({ plataforma: 'UBER', neto: 300, viajes: 10, km: 100, horas: 5 }),
      registro({ plataforma: 'UBER', neto: 100, viajes: 6, km: 50, horas: 3 }),
      registro({ plataforma: 'DIDI', neto: 450, viajes: 15, km: 90, horas: 6 }),
    ]);

    const uber = comparacion.plataformas.find((p) => p.plataforma === 'UBER');
    const didi = comparacion.plataformas.find((p) => p.plataforma === 'DIDI');

    expect(uber).toMatchObject({
      jornadas: 2,
      neto: 400,
      viajes: 16,
      km: 150,
      horas: 8,
      netoPorHora: 50,
      netoPorViaje: 25,
    });
    expect(uber?.netoPorKm).toBeCloseTo(400 / 150, 10);
    expect(didi).toMatchObject({
      jornadas: 1,
      neto: 450,
      netoPorHora: 75,
      netoPorViaje: 30,
      netoPorKm: 5,
    });
    expect(comparacion.comparable).toBe(true);
    expect(comparacion.mejor).toBe('DIDI');
  });

  it('excludes VARIAS and jornadas without platform', () => {
    const comparacion = compararPlataformas([
      registro({ plataforma: 'UBER', neto: 100, viajes: 5, km: 50, horas: 4 }),
      registro({ plataforma: 'VARIAS', neto: 9999, viajes: 1, km: 1, horas: 1 }),
      registro({ plataforma: null, neto: 9999, viajes: 1, km: 1, horas: 1 }),
    ]);

    expect(comparacion.plataformas.map((p) => p.plataforma)).toEqual(['UBER']);
    expect(comparacion.comparable).toBe(false);
    expect(comparacion.mejor).toBeNull();
  });

  it('is not comparable with fewer than two platforms that have data', () => {
    expect(compararPlataformas([])).toEqual({
      plataformas: [],
      comparable: false,
      mejor: null,
    });

    const una = compararPlataformas([
      registro({ plataforma: 'INDRIVE', neto: 200, viajes: 4, km: 40, horas: 2 }),
      registro({ plataforma: 'INDRIVE', neto: 100, viajes: 2, km: 20, horas: 1 }),
    ]);
    expect(una.plataformas).toHaveLength(1);
    expect(una.comparable).toBe(false);
    expect(una.mejor).toBeNull();
  });

  it('returns null instead of dividing by zero', () => {
    const comparacion = compararPlataformas([
      registro({ plataforma: 'UBER', neto: 100, viajes: 0, km: 0, horas: null }),
      registro({ plataforma: 'DIDI', neto: 80, viajes: 4, km: 40, horas: 0 }),
    ]);

    const uber = comparacion.plataformas.find((p) => p.plataforma === 'UBER');
    const didi = comparacion.plataformas.find((p) => p.plataforma === 'DIDI');

    expect(uber).toMatchObject({
      horas: null,
      netoPorHora: null,
      netoPorViaje: null,
      netoPorKm: null,
    });
    // zero hours count as "not captured"
    expect(didi).toMatchObject({ horas: null, netoPorHora: null, netoPorViaje: 20, netoPorKm: 2 });
    expect(comparacion.comparable).toBe(true);
    expect(comparacion.mejor).toBeNull();
  });

  it('keeps jornadas without hours out of the per-hour figure only', () => {
    // UBER: neto 400 over 8 h with hours -> 50/h; the 50 neto of the jornada
    // without hours is excluded from per-hour but included in the other metrics:
    // neto 450, viajes 16 + 2 = 18 -> 25/viaje, km 150 + 10 = 160 -> 2.8125/km
    const comparacion = compararPlataformas([
      registro({ plataforma: 'UBER', neto: 400, viajes: 16, km: 150, horas: 8 }),
      registro({ plataforma: 'UBER', neto: 50, viajes: 2, km: 10, horas: null }),
      registro({ plataforma: 'DIDI', neto: 90, viajes: 3, km: 30, horas: 3 }),
    ]);

    const uber = comparacion.plataformas.find((p) => p.plataforma === 'UBER');

    expect(uber).toMatchObject({
      neto: 450,
      horas: 8,
      netoPorHora: 50,
      netoPorViaje: 25,
      netoPorKm: 2.8125,
    });
    // DIDI: 90 / 3 = 30/h < 50/h
    expect(comparacion.mejor).toBe('UBER');
  });

  it('picks the highest net per hour and breaks ties by fixed platform order', () => {
    const empate = compararPlataformas([
      registro({ plataforma: 'INDRIVE', neto: 100, viajes: 1, km: 1, horas: 2 }),
      registro({ plataforma: 'DIDI', neto: 150, viajes: 1, km: 1, horas: 3 }),
    ]);
    // both 50/h: DIDI comes before INDRIVE in the fixed order
    expect(empate.mejor).toBe('DIDI');
    expect(empate.plataformas.map((p) => p.plataforma)).toEqual(['DIDI', 'INDRIVE']);
  });

  it('can rank a platform with negative net per hour', () => {
    const comparacion = compararPlataformas([
      registro({ plataforma: 'UBER', neto: -40, viajes: 2, km: 20, horas: 4 }),
      registro({ plataforma: 'DIDI', neto: -20, viajes: 2, km: 20, horas: 4 }),
    ]);
    // -5/h beats -10/h
    expect(comparacion.mejor).toBe('DIDI');
  });
});
