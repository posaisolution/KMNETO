import { describe, expect, it } from 'vitest';

import { calcularPeriodo } from '../calc/calc';
import { mensajeResultado } from './explicar-resultado';

describe('mensajeResultado', () => {
  it('explains the acceptance example: loss, renta is the main cost, both minimums', () => {
    // costo = 500 + 2143 = 2643; neto = 2594.30 - 2643 = -48.70
    // renta = 2143 / 2594.30 = 82.6% -> 83%; minimos: 2643 / 10 = 264.30 y 2643 / 6 = 440.50
    const resultado = calcularPeriodo({
      viajes: 10,
      horasConectado: 6,
      km: 100,
      ingresoPlataforma: 2594.3,
      gastoRealGasolina: 500,
      rentaPeriodo: 2143,
    });

    expect(mensajeResultado(resultado, 'dia')).toBe(
      'Este día perdiste $48.70. La renta se llevó el 83% de lo que cobraste. ' +
        'Para salir tablas necesitabas al menos $264.30 por viaje o $440.50 por hora.'
    );
  });

  it('uses weekly wording for a week', () => {
    const resultado = calcularPeriodo({
      viajes: 10,
      horasConectado: 6,
      km: 100,
      ingresoPlataforma: 2594.3,
      gastoRealGasolina: 500,
      rentaPeriodo: 2143,
    });

    expect(mensajeResultado(resultado, 'semana')).toMatch(/^Esta semana perdiste \$48\.70\./);
  });

  it('keeps only the per-trip minimum when no hours were captured', () => {
    // ingreso 100, gasolina 300 -> neto -200; 300 / 10 = 30; gasolina = 300 / 100 = 300%
    const resultado = calcularPeriodo({
      viajes: 10,
      km: 100,
      ingresoPlataforma: 100,
      gastoRealGasolina: 300,
    });

    expect(mensajeResultado(resultado, 'dia')).toBe(
      'Este día perdiste $200.00. La gasolina se llevó el 300% de lo que cobraste. ' +
        'Para salir tablas necesitabas al menos $30.00 por viaje.'
    );
  });

  it('omits the main cost and the minimums when they cannot be computed', () => {
    const resultado = calcularPeriodo({
      viajes: 0,
      km: 0,
      ingresoPlataforma: 0,
      rentaPeriodo: 200,
    });

    expect(mensajeResultado(resultado, 'dia')).toBe('Este día perdiste $200.00.');
  });

  it('explains a profit with the net per hour and the biggest cost', () => {
    // neto 1000 - 400 = 600; 600 / 8 = 75 por hora; gasolina 250 / 1000 = 25%
    const resultado = calcularPeriodo({
      viajes: 10,
      horasConectado: 8,
      km: 100,
      ingresoPlataforma: 1000,
      gastoRealGasolina: 250,
      rentaPeriodo: 150,
    });

    expect(mensajeResultado(resultado, 'dia')).toBe(
      'Te quedaron $600.00 limpios: $75.00 por hora. ' +
        'Tu gasto más grande fue la gasolina (25% del ingreso).'
    );
  });

  it('omits the per-hour part of a profit when there are no hours', () => {
    const resultado = calcularPeriodo({
      viajes: 10,
      km: 100,
      ingresoPlataforma: 1000,
      gastoRealGasolina: 250,
      rentaPeriodo: 150,
    });

    expect(mensajeResultado(resultado, 'dia')).toBe(
      'Te quedaron $600.00 limpios. Tu gasto más grande fue la gasolina (25% del ingreso).'
    );
  });

  it('omits the biggest cost of a profit when there are no costs', () => {
    const resultado = calcularPeriodo({ viajes: 5, km: 50, ingresoPlataforma: 1000 });

    expect(mensajeResultado(resultado, 'dia')).toBe('Te quedaron $1,000.00 limpios.');
  });

  it('says break even when the net is exactly zero', () => {
    const resultado = calcularPeriodo({
      viajes: 4,
      km: 40,
      ingresoPlataforma: 500,
      gastoRealGasolina: 500,
    });

    expect(mensajeResultado(resultado, 'dia')).toBe(
      'Este día quedaste en tablas: lo que cobraste fue justo lo que gastaste.'
    );
  });

  it('never prints NaN or Infinity', () => {
    const resultado = calcularPeriodo({ viajes: 0, km: 0, ingresoPlataforma: 0 });

    expect(mensajeResultado(resultado, 'semana')).not.toMatch(/NaN|Infinity/);
  });
});
