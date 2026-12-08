import { describe, expect, it } from 'vitest';

import { perfilAValores, valoresAPerfil } from './perfil-carro-form';

describe('perfilAValores', () => {
  it('returns an empty form and "rented" for no profile', () => {
    expect(perfilAValores(null)).toEqual({ esRentado: true, valores: {} });
  });

  it('turns stored numbers into editable strings and skips nulls', () => {
    expect(
      perfilAValores({
        esRentado: false,
        rentaDia: 350,
        rentaSemana: null,
        rendimientoKmPorLitro: 12.5,
        precioLitro: 24.8,
        celularDia: null,
        celularSemana: 120,
      }),
    ).toEqual({
      esRentado: false,
      valores: {
        rentaDia: '350',
        rendimientoKmPorLitro: '12.5',
        precioLitro: '24.8',
        celularSemana: '120',
      },
    });
  });
});

describe('valoresAPerfil', () => {
  it('maps blanks to null and numeric text to numbers, with no derivation', () => {
    expect(
      valoresAPerfil(true, {
        rentaDia: '350',
        rentaSemana: '',
        rendimientoKmPorLitro: '12.5',
        precioLitro: '1,024.5',
        celularDia: '  ',
      }),
    ).toEqual({
      esRentado: true,
      rentaDia: 350,
      rentaSemana: null,
      rendimientoKmPorLitro: 12.5,
      precioLitro: 1024.5,
      celularDia: null,
      celularSemana: null,
    });
  });

  it('keeps unparseable text as NaN so validation rejects it', () => {
    expect(Number.isNaN(valoresAPerfil(true, { rentaDia: '.' }).rentaDia)).toBe(true);
  });
});
