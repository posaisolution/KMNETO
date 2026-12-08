import { describe, expect, it } from 'vitest';

import { calcularPeriodo } from './calc';
import { costoPrincipal, explicarResultado } from './explicar';

describe('costoPrincipal', () => {
  it('picks the largest cost and its share of the income', () => {
    // ingreso 2594.30; gasolina 500; renta 2143 -> renta, 2143 / 2594.30
    const resultado = calcularPeriodo({
      viajes: 10,
      km: 100,
      ingresoPlataforma: 2594.3,
      gastoRealGasolina: 500,
      rentaPeriodo: 2143,
    });

    const principal = costoPrincipal(resultado);

    expect(principal?.rubro).toBe('renta');
    expect(principal?.monto).toBe(2143);
    expect(principal?.fraccionIngreso).toBeCloseTo(2143 / 2594.3, 10);
  });

  it('breaks ties in the fixed order gasolina, renta, celular, imprevistos, otros', () => {
    const resultado = calcularPeriodo({
      viajes: 5,
      km: 50,
      ingresoPlataforma: 1000,
      gastoRealGasolina: 100,
      rentaPeriodo: 100,
      otrosGastosPeriodo: 100,
    });

    expect(costoPrincipal(resultado)?.rubro).toBe('gasolina');
  });

  it('returns null when every cost is zero', () => {
    const resultado = calcularPeriodo({ viajes: 5, km: 50, ingresoPlataforma: 1000 });

    expect(costoPrincipal(resultado)).toBeNull();
  });

  it('returns null when there is no income to take a share of', () => {
    const resultado = calcularPeriodo({
      viajes: 5,
      km: 50,
      ingresoPlataforma: 0,
      rentaPeriodo: 300,
    });

    expect(costoPrincipal(resultado)).toBeNull();
  });
});

describe('explicarResultado', () => {
  it('explains a loss with the main cost and both break-even minimums', () => {
    // costo = 500 + 2143 = 2643; neto = 2594.30 - 2643 = -48.70
    // minimo por viaje = 2643 / 10 = 264.30; por hora = 2643 / 6 = 440.50
    const resultado = calcularPeriodo({
      viajes: 10,
      horasConectado: 6,
      km: 100,
      ingresoPlataforma: 2594.3,
      gastoRealGasolina: 500,
      rentaPeriodo: 2143,
    });

    const explicacion = explicarResultado(resultado);

    expect(explicacion.estado).toBe('perdida');
    expect(explicacion.neto).toBeCloseTo(-48.7, 10);
    expect(explicacion.costoPrincipal?.rubro).toBe('renta');
    expect(explicacion.minimoPorViaje).toBeCloseTo(264.3, 10);
    expect(explicacion.minimoPorHora).toBeCloseTo(440.5, 10);
  });

  it('omits the per-hour numbers when no hours were captured', () => {
    const resultado = calcularPeriodo({
      viajes: 10,
      km: 100,
      ingresoPlataforma: 100,
      gastoRealGasolina: 300,
    });

    const explicacion = explicarResultado(resultado);

    expect(explicacion.estado).toBe('perdida');
    expect(explicacion.minimoPorViaje).toBe(30);
    expect(explicacion.minimoPorHora).toBeNull();
    expect(explicacion.netoPorHora).toBeNull();
  });

  it('explains a profit with the net per hour', () => {
    // ingreso 1000; costo 400 (gasolina 250 + renta 150); neto 600; 8 horas -> 75 por hora
    const resultado = calcularPeriodo({
      viajes: 10,
      horasConectado: 8,
      km: 100,
      ingresoPlataforma: 1000,
      gastoRealGasolina: 250,
      rentaPeriodo: 150,
    });

    const explicacion = explicarResultado(resultado);

    expect(explicacion.estado).toBe('ganancia');
    expect(explicacion.neto).toBe(600);
    expect(explicacion.netoPorHora).toBe(75);
    expect(explicacion.costoPrincipal?.rubro).toBe('gasolina');
    expect(explicacion.costoPrincipal?.fraccionIngreso).toBe(0.25);
  });

  it('reports break even when the net is exactly zero', () => {
    const resultado = calcularPeriodo({
      viajes: 4,
      km: 40,
      ingresoPlataforma: 500,
      gastoRealGasolina: 500,
    });

    expect(explicarResultado(resultado).estado).toBe('tablas');
  });

  it('treats a net that rounds to zero cents as break even', () => {
    const resultado = calcularPeriodo({
      viajes: 4,
      km: 40,
      ingresoPlataforma: 500,
      gastoRealGasolina: 500.001,
    });

    expect(explicarResultado(resultado).estado).toBe('tablas');
  });

  it('never returns NaN or Infinity with zero trips', () => {
    const resultado = calcularPeriodo({
      viajes: 0,
      km: 0,
      ingresoPlataforma: 0,
      rentaPeriodo: 200,
    });

    const explicacion = explicarResultado(resultado);

    expect(explicacion.estado).toBe('perdida');
    expect(explicacion.minimoPorViaje).toBeNull();
    expect(explicacion.minimoPorHora).toBeNull();
    expect(explicacion.costoPrincipal).toBeNull();
  });
});
