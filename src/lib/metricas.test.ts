import { describe, expect, it } from 'vitest';

import {
  estimarMeta,
  evaluarReto,
  haySemanaSolapada,
  jornadaMasCara,
  validarMetaSemanal,
  mejoresDias,
  resumir,
  ultimaSemana,
  type RegistroDia,
} from './metricas';

// Fechas de referencia con hora local (México ya no usa horario de verano).
const lunes2Nov = new Date(2026, 10, 2, 9, 0, 0); // lunes
const viernes6Nov = new Date(2026, 10, 6, 9, 0, 0); // viernes
const lunes9Nov = new Date(2026, 10, 9, 9, 0, 0); // lunes
const miercoles28Oct = new Date(2026, 9, 28, 9, 0, 0); // miércoles, 9 días antes

function registro(
  fecha: Date,
  neto: number,
  viajes: number,
  km: number,
  horas: number | null,
): RegistroDia {
  return { fecha, neto, viajes, km, horas };
}

describe('ultimaSemana', () => {
  it('conserva solo los registros dentro de los 7 días previos al más reciente', () => {
    const registros = [
      registro(miercoles28Oct, 300, 8, 80, 6),
      registro(lunes2Nov, 400, 10, 100, 8),
      registro(viernes6Nov, 600, 12, 120, 10),
    ];

    const ventana = ultimaSemana(registros);

    expect(ventana.map((r) => r.fecha)).toEqual([lunes2Nov, viernes6Nov]);
  });

  it('no depende del orden de entrada', () => {
    const registros = [
      registro(viernes6Nov, 600, 12, 120, 10),
      registro(lunes2Nov, 400, 10, 100, 8),
    ];

    expect(ultimaSemana(registros)).toHaveLength(2);
  });

  it('devuelve una lista vacía sin registros', () => {
    expect(ultimaSemana([])).toEqual([]);
  });
});

describe('resumir', () => {
  it('suma los totales y calcula los promedios de la ventana', () => {
    const resumen = resumir([
      registro(lunes2Nov, 400, 10, 100, 8),
      registro(viernes6Nov, 600, 12, 120, 10),
    ]);

    expect(resumen).not.toBeNull();
    expect(resumen!.jornadas).toBe(2);
    expect(resumen!.neto).toBe(1000);
    expect(resumen!.viajes).toBe(22);
    expect(resumen!.km).toBe(220);
    expect(resumen!.horas).toBe(18);
    expect(resumen!.netoPorJornada).toBe(500);
    expect(resumen!.netoPorViaje).toBeCloseTo(45.4545, 4);
    expect(resumen!.netoPorHora).toBeCloseTo(55.5556, 4);
  });

  it('calcula el neto por hora solo con las jornadas que capturaron horas', () => {
    // 800 de neto y 8 horas => $100/h; la jornada sin horas no entra al promedio.
    const resumen = resumir([
      registro(lunes2Nov, 400, 10, 100, null),
      registro(viernes6Nov, 400, 10, 100, 8),
    ]);

    expect(resumen!.horas).toBe(8);
    expect(resumen!.netoPorHora).toBe(50);
    // Los totales sí incluyen todas las jornadas.
    expect(resumen!.neto).toBe(800);
    expect(resumen!.netoPorViaje).toBe(40);
  });

  it('devuelve null cuando no hay jornadas', () => {
    expect(resumir([])).toBeNull();
  });

  it('devuelve null en los promedios que no tienen denominador', () => {
    const resumen = resumir([registro(lunes2Nov, 400, 0, 100, null)]);

    expect(resumen!.netoPorViaje).toBeNull();
    expect(resumen!.netoPorHora).toBeNull();
    expect(resumen!.horas).toBeNull();
  });
});

describe('mejoresDias', () => {
  it('agrupa por día de la semana y ordena por promedio neto', () => {
    const dias = mejoresDias([
      registro(lunes2Nov, 400, 10, 100, 8),
      registro(lunes9Nov, 600, 12, 120, 10),
      registro(viernes6Nov, 800, 14, 140, 11),
    ]);

    expect(dias).toEqual([
      { dia: 5, promedioNeto: 800, jornadas: 1 },
      { dia: 1, promedioNeto: 500, jornadas: 2 },
    ]);
  });

  it('devuelve una lista vacía sin registros', () => {
    expect(mejoresDias([])).toEqual([]);
  });
});

describe('estimarMeta', () => {
  it('calcula viajes y horas necesarias con los promedios dados', () => {
    const estimacion = estimarMeta({
      metaSemanal: 5000,
      netoPorViaje: 100,
      netoPorHora: 150,
    });

    expect(estimacion).toEqual({
      meta: 5000,
      viajes: 50,
      horas: 33.4,
      alcanzable: true,
    });
  });

  it('redondea los viajes hacia arriba porque no se pueden hacer fracciones', () => {
    const estimacion = estimarMeta({
      metaSemanal: 5000,
      netoPorViaje: 60,
      netoPorHora: null,
    });

    // 5000 / 60 = 83.33 => 84 viajes
    expect(estimacion.viajes).toBe(84);
    expect(estimacion.horas).toBeNull();
    expect(estimacion.alcanzable).toBe(true);
  });

  it('no estima cuando el promedio es cero o negativo', () => {
    const estimacion = estimarMeta({
      metaSemanal: 5000,
      netoPorViaje: 0,
      netoPorHora: -20,
    });

    expect(estimacion.viajes).toBeNull();
    expect(estimacion.horas).toBeNull();
    expect(estimacion.alcanzable).toBe(false);
  });

  it('no estima con una meta de cero', () => {
    const estimacion = estimarMeta({
      metaSemanal: 0,
      netoPorViaje: 100,
      netoPorHora: 100,
    });

    expect(estimacion.viajes).toBeNull();
    expect(estimacion.horas).toBeNull();
    expect(estimacion.alcanzable).toBe(false);
  });
});

describe('evaluarReto', () => {
  it('estimates with positive averages', () => {
    // meta 5000 / 25 por viaje = 200 viajes; 5000 / 50 por hora = 100 horas
    const reto = evaluarReto({ metaSemanal: 5000, netoPorViaje: 25, netoPorHora: 50, jornadas: 5 });

    expect(reto.estado).toBe('estimable');
    expect(reto.estimacion).toMatchObject({ viajes: 200, horas: 100 });
    expect(reto.pocasJornadas).toBe(false);
  });

  it('flags a negative net per trip as without margin and gives no estimate', () => {
    const reto = evaluarReto({ metaSemanal: 5000, netoPorViaje: -3, netoPorHora: 10, jornadas: 5 });

    expect(reto.estado).toBe('sinMargen');
    expect(reto.estimacion).toBeNull();
  });

  it('flags a net per hour of exactly zero as without margin', () => {
    const reto = evaluarReto({ metaSemanal: 5000, netoPorViaje: 10, netoPorHora: 0, jornadas: 5 });

    expect(reto.estado).toBe('sinMargen');
  });

  it('flags without margin even before the driver writes a goal', () => {
    const reto = evaluarReto({ metaSemanal: null, netoPorViaje: -1, netoPorHora: null, jornadas: 4 });

    expect(reto.estado).toBe('sinMargen');
  });

  it('has no data when both averages are null', () => {
    const reto = evaluarReto({ metaSemanal: 5000, netoPorViaje: null, netoPorHora: null, jornadas: 0 });

    expect(reto.estado).toBe('sinDatos');
    expect(reto.estimacion).toBeNull();
  });

  it('is estimable without an estimate while there is no valid goal', () => {
    expect(
      evaluarReto({ metaSemanal: null, netoPorViaje: 25, netoPorHora: null, jornadas: 5 }),
    ).toMatchObject({ estado: 'estimable', estimacion: null });
    expect(
      evaluarReto({ metaSemanal: 0, netoPorViaje: 25, netoPorHora: null, jornadas: 5 }).estimacion,
    ).toBeNull();
  });

  it('warns about few jornadas below three, not at three', () => {
    const base = { metaSemanal: 5000, netoPorViaje: 25, netoPorHora: 50 };

    expect(evaluarReto({ ...base, jornadas: 1 }).pocasJornadas).toBe(true);
    expect(evaluarReto({ ...base, jornadas: 2 }).pocasJornadas).toBe(true);
    expect(evaluarReto({ ...base, jornadas: 3 }).pocasJornadas).toBe(false);
  });
});

describe('jornadaMasCara', () => {
  const dia = (id: string | undefined, costoTotal: number | undefined) => ({
    ...registro(lunes2Nov, 0, 1, 1, null),
    id,
    costoTotal,
  });

  it('returns the jornada with the highest total cost', () => {
    expect(jornadaMasCara([dia('a', 300), dia('b', 900), dia('c', 450)])).toEqual({
      id: 'b',
      costoTotal: 900,
    });
  });

  it('keeps the first one on a tie', () => {
    expect(jornadaMasCara([dia('a', 300), dia('b', 900), dia('c', 900)])?.id).toBe('b');
  });

  it('ignores rows without id or cost and returns null when none is left', () => {
    expect(jornadaMasCara([dia(undefined, 999), dia('a', undefined)])).toBeNull();
    expect(jornadaMasCara([])).toBeNull();
  });
});

describe('validarMetaSemanal', () => {
  it('treats an empty field as no goal yet, not as an error', () => {
    expect(validarMetaSemanal('')).toEqual({ tipo: 'vacia' });
    expect(validarMetaSemanal('   ')).toEqual({ tipo: 'vacia' });
  });

  it('accepts positive numbers up to 100000 inclusive', () => {
    expect(validarMetaSemanal('5000')).toEqual({ tipo: 'valida', valor: 5000 });
    expect(validarMetaSemanal('0.5')).toEqual({ tipo: 'valida', valor: 0.5 });
    expect(validarMetaSemanal('100000')).toEqual({ tipo: 'valida', valor: 100000 });
  });

  it('accepts thousands separators like the calculator does', () => {
    expect(validarMetaSemanal('1,500')).toEqual({ tipo: 'valida', valor: 1500 });
  });

  it('rejects zero and negatives', () => {
    expect(validarMetaSemanal('0')).toEqual({ tipo: 'invalida', motivo: 'noPositiva' });
    expect(validarMetaSemanal('-5')).toEqual({ tipo: 'invalida', motivo: 'noPositiva' });
  });

  it('rejects amounts above the maximum', () => {
    expect(validarMetaSemanal('100001')).toEqual({ tipo: 'invalida', motivo: 'masDelMaximo' });
  });

  it('rejects text, NaN and Infinity', () => {
    expect(validarMetaSemanal('abc')).toEqual({ tipo: 'invalida', motivo: 'noNumero' });
    expect(validarMetaSemanal('NaN')).toEqual({ tipo: 'invalida', motivo: 'noNumero' });
    expect(validarMetaSemanal('Infinity')).toEqual({ tipo: 'invalida', motivo: 'noNumero' });
  });
});

describe('registros semanales', () => {
  const dia = (fecha: Date, neto = 700): RegistroDia => ({
    ...registro(fecha, neto, 10, 100, 8),
    id: 'dia',
    costoTotal: 200,
  });
  const semana = (fecha: Date, neto = 4000): RegistroDia => ({
    ...registro(fecha, neto, 50, 500, 40),
    id: 'semana',
    costoTotal: 1000,
    esSemana: true,
  });

  it('cuentan en totales y promedios, pero no como jornadas ni en el neto por jornada', () => {
    const resumen = resumir([dia(lunes2Nov), semana(viernes6Nov)])!;

    expect(resumen.jornadas).toBe(1);
    expect(resumen.semanas).toBe(1);
    expect(resumen.neto).toBe(4700);
    expect(resumen.viajes).toBe(60);
    expect(resumen.km).toBe(600);
    expect(resumen.horas).toBe(48);
    expect(resumen.netoPorJornada).toBe(700);
    expect(resumen.netoPorViaje).toBeCloseTo(78.3333, 4);
    expect(resumen.netoPorHora).toBeCloseTo(97.9167, 4);
  });

  it('dejan el neto por jornada en null cuando no hay días', () => {
    const resumen = resumir([semana(lunes2Nov)])!;

    expect(resumen.jornadas).toBe(0);
    expect(resumen.netoPorJornada).toBeNull();
    expect(resumen.netoPorViaje).toBe(80);
    expect(resumen.netoPorHora).toBe(100);
  });

  it('no entran en los mejores días', () => {
    expect(mejoresDias([dia(lunes2Nov), semana(viernes6Nov)])).toEqual([
      { dia: 1, promedioNeto: 700, jornadas: 1 },
    ]);
  });

  it('no son la jornada más cara', () => {
    expect(jornadaMasCara([dia(lunes2Nov), semana(viernes6Nov)])).toEqual({
      id: 'dia',
      costoTotal: 200,
    });
    expect(jornadaMasCara([semana(viernes6Nov)])).toBeNull();
  });

  it.each([
    ['el mismo día', new Date(2026, 10, 9, 23, 0), true],
    ['6 días antes', new Date(2026, 10, 3, 1, 0), true],
    ['7 días antes', new Date(2026, 10, 2, 23, 0), false],
    ['un día después', new Date(2026, 10, 10, 1, 0), false],
  ])('detecta posible doble conteo con un día %s', (_caso, fechaDia, esperado) => {
    expect(haySemanaSolapada([semana(lunes9Nov), dia(fechaDia)])).toBe(esperado);
  });

  it('no marca doble conteo sin la combinación de semana y día', () => {
    expect(haySemanaSolapada([semana(lunes9Nov), semana(lunes9Nov)])).toBe(false);
    expect(haySemanaSolapada([dia(lunes9Nov), dia(lunes9Nov)])).toBe(false);
    expect(haySemanaSolapada([])).toBe(false);
  });

  it('quitan el aviso de pocas jornadas del reto', () => {
    const base = { metaSemanal: null, netoPorViaje: 80, netoPorHora: 100, jornadas: 0 };

    expect(evaluarReto({ ...base, semanas: 1 }).pocasJornadas).toBe(false);
    expect(evaluarReto({ ...base, semanas: 0 }).pocasJornadas).toBe(true);
  });
});
