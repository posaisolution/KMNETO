import { describe, expect, it } from 'vitest';

import { MAX_DINERO, savePerfilCarroSchema } from './perfil-carro-schema';

const base = { esRentado: true };

describe('savePerfilCarroSchema', () => {
  it('accepts only the type with every other field omitted', () => {
    expect(savePerfilCarroSchema.safeParse(base).success).toBe(true);
  });

  it('accepts a full profile', () => {
    const result = savePerfilCarroSchema.safeParse({
      esRentado: true,
      rentaDia: 350,
      rentaSemana: 2100,
      rendimientoKmPorLitro: 12.5,
      precioLitro: 24.8,
      celularDia: 20,
      celularSemana: 120,
    });
    expect(result.success).toBe(true);
  });

  it('accepts null as "not set" for optional fields', () => {
    expect(
      savePerfilCarroSchema.safeParse({ ...base, rentaDia: null, precioLitro: null }).success,
    ).toBe(true);
  });

  it('requires the rented/own type', () => {
    expect(savePerfilCarroSchema.safeParse({}).success).toBe(false);
  });

  it.each(['rentaDia', 'rentaSemana', 'celularDia', 'celularSemana'])(
    'allows 0 and rejects negatives or values above the maximum for %s',
    (field) => {
      expect(savePerfilCarroSchema.safeParse({ ...base, [field]: 0 }).success).toBe(true);
      expect(savePerfilCarroSchema.safeParse({ ...base, [field]: -1 }).success).toBe(false);
      expect(savePerfilCarroSchema.safeParse({ ...base, [field]: MAX_DINERO }).success).toBe(true);
      expect(savePerfilCarroSchema.safeParse({ ...base, [field]: MAX_DINERO + 1 }).success).toBe(
        false,
      );
    },
  );

  it('requires rendimiento > 0 and <= 50', () => {
    const f = (v: number) =>
      savePerfilCarroSchema.safeParse({ ...base, rendimientoKmPorLitro: v }).success;
    expect(f(0)).toBe(false);
    expect(f(0.1)).toBe(true);
    expect(f(50)).toBe(true);
    expect(f(50.1)).toBe(false);
  });

  it('requires precio por litro > 0 and <= 100', () => {
    const f = (v: number) => savePerfilCarroSchema.safeParse({ ...base, precioLitro: v }).success;
    expect(f(0)).toBe(false);
    expect(f(24.5)).toBe(true);
    expect(f(100)).toBe(true);
    expect(f(100.5)).toBe(false);
  });

  it('rejects NaN and Infinity', () => {
    expect(savePerfilCarroSchema.safeParse({ ...base, rentaDia: NaN }).success).toBe(false);
    expect(savePerfilCarroSchema.safeParse({ ...base, rentaDia: Infinity }).success).toBe(false);
  });
});
