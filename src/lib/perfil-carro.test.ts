import { describe, expect, it } from 'vitest';

import { prefillDesdePerfil, type PerfilCarro } from './perfil-carro';

const completo: PerfilCarro = {
  esRentado: true,
  rentaDia: 350,
  rentaSemana: 2100,
  rendimientoKmPorLitro: 12.5,
  precioLitro: 24.8,
  celularDia: 20,
  celularSemana: 120,
};

describe('prefillDesdePerfil', () => {
  it('uses the per-day amounts for "dia"', () => {
    expect(prefillDesdePerfil(completo, 'dia')).toEqual({
      rentaPeriodo: '350',
      celularRecargasPeriodo: '20',
      rendimientoKmPorLitro: '12.5',
      precioLitro: '24.8',
    });
  });

  it('uses the per-week amounts for "semana"', () => {
    expect(prefillDesdePerfil(completo, 'semana')).toEqual({
      rentaPeriodo: '2100',
      celularRecargasPeriodo: '120',
      rendimientoKmPorLitro: '12.5',
      precioLitro: '24.8',
    });
  });

  it('never derives one period from the other (week empty stays empty)', () => {
    const soloDia = { ...completo, rentaSemana: null, celularSemana: null };
    expect(prefillDesdePerfil(soloDia, 'semana')).toEqual({
      rendimientoKmPorLitro: '12.5',
      precioLitro: '24.8',
    });
  });

  it('never derives the day from the week', () => {
    const soloSemana = { ...completo, rentaDia: null, celularDia: null };
    expect(prefillDesdePerfil(soloSemana, 'dia')).toEqual({
      rendimientoKmPorLitro: '12.5',
      precioLitro: '24.8',
    });
  });

  it('does not prefill rent for an own car but keeps the rest', () => {
    expect(prefillDesdePerfil({ ...completo, esRentado: false }, 'dia')).toEqual({
      celularRecargasPeriodo: '20',
      rendimientoKmPorLitro: '12.5',
      precioLitro: '24.8',
    });
  });

  it('treats a saved 0 as a value, not as empty', () => {
    expect(prefillDesdePerfil({ ...completo, rentaDia: 0 }, 'dia').rentaPeriodo).toBe('0');
  });

  it('returns nothing for an empty profile', () => {
    const vacio: PerfilCarro = {
      esRentado: true,
      rentaDia: null,
      rentaSemana: null,
      rendimientoKmPorLitro: null,
      precioLitro: null,
      celularDia: null,
      celularSemana: null,
    };
    expect(prefillDesdePerfil(vacio, 'dia')).toEqual({});
    expect(prefillDesdePerfil(vacio, 'semana')).toEqual({});
  });
});
