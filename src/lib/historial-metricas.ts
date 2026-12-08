/**
 * Rangos de periodo y comparación para el historial de métricas.
 *
 * Funciones puras: sin Prisma ni UI. Los días se cuentan en hora local, igual
 * que `metricas.ts` y `format-date.ts`, sin librerías de fechas.
 */

export const PERIODOS = ['7d', 'mes', 'mes-anterior', '3m'] as const;

export type PeriodoId = (typeof PERIODOS)[number];

export const PERIODO_POR_DEFECTO: PeriodoId = '7d';

/** `desde` incluido, `hasta` excluido; ambos a medianoche local. */
export type Rango = { desde: Date; hasta: Date };

export type RangosDePeriodo = { actual: Rango; previo: Rango };

export function esPeriodo(valor: unknown): valor is PeriodoId {
  return typeof valor === 'string' && (PERIODOS as readonly string[]).includes(valor);
}

/** Valor inválido, ausente o repetido en la URL: se usa `7d`. */
export function parsePeriodo(valor: string | string[] | undefined): PeriodoId {
  return esPeriodo(valor) ? valor : PERIODO_POR_DEFECTO;
}

function dia(base: Date, offset: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
}

function primerDiaDeMes(base: Date, offsetMeses: number): Date {
  return new Date(base.getFullYear(), base.getMonth() + offsetMeses, 1);
}

/**
 * Rango del periodo elegido y del periodo previo equivalente.
 *
 * - `7d`: hoy y los 6 días anteriores; previo = los 7 días de antes.
 * - `mes`: del día 1 a hoy. El mes en curso nunca está completo, así que el
 *   previo cubre los mismos días transcurridos del mes anterior (con tope en
 *   el fin de ese mes), para comparar peras con peras.
 * - `mes-anterior`: el mes anterior completo contra el mes completo de antes.
 * - `3m`: hoy y los 89 días anteriores; previo = los 90 días de antes.
 */
export function rangoDePeriodo(periodo: PeriodoId, ahora: Date): RangosDePeriodo {
  const hoy = dia(ahora, 0);
  const manana = dia(ahora, 1);

  switch (periodo) {
    case '7d':
      return {
        actual: { desde: dia(ahora, -6), hasta: manana },
        previo: { desde: dia(ahora, -13), hasta: dia(ahora, -6) },
      };
    case 'mes': {
      const inicioMes = primerDiaDeMes(hoy, 0);
      const inicioPrevio = primerDiaDeMes(hoy, -1);
      const transcurridos = hoy.getDate();
      const mismoDia = new Date(
        inicioPrevio.getFullYear(),
        inicioPrevio.getMonth(),
        1 + transcurridos,
      );
      return {
        actual: { desde: inicioMes, hasta: manana },
        previo: {
          desde: inicioPrevio,
          hasta: mismoDia.getTime() > inicioMes.getTime() ? inicioMes : mismoDia,
        },
      };
    }
    case 'mes-anterior':
      return {
        actual: { desde: primerDiaDeMes(hoy, -1), hasta: primerDiaDeMes(hoy, 0) },
        previo: { desde: primerDiaDeMes(hoy, -2), hasta: primerDiaDeMes(hoy, -1) },
      };
    case '3m':
      return {
        actual: { desde: dia(ahora, -89), hasta: manana },
        previo: { desde: dia(ahora, -179), hasta: dia(ahora, -89) },
      };
  }
}

/**
 * Cambio porcentual del neto contra el periodo previo (12 = +12 %).
 * null cuando no hay base de comparación: previo ausente, cero o no finito.
 * Se divide entre |previo| para que mejorar de -100 a -50 cuente como subida.
 */
export function compararNeto(
  actual: number,
  previo: number | null | undefined,
): number | null {
  if (
    previo === null ||
    previo === undefined ||
    !Number.isFinite(actual) ||
    !Number.isFinite(previo) ||
    previo === 0
  ) {
    return null;
  }
  return ((actual - previo) / Math.abs(previo)) * 100;
}

/** Semanas que dibuja la gráfica: 8 caben legibles en un celular de 375 px. */
export const SEMANAS_GRAFICA = 8;

export type NetoSemana = {
  /** Lunes de la semana, a medianoche local. */
  inicio: Date;
  /** Suma del neto de las jornadas de la semana (0 si no hubo). */
  neto: number;
  jornadas: number;
};

/**
 * Neto por semana (lunes a domingo) de las últimas `SEMANAS_GRAFICA` semanas,
 * de la más antigua a la actual. Las semanas sin jornadas salen en cero.
 * El neto de cada jornada ya viene del motor de cálculo: aquí solo se suma.
 */
export function netoPorSemana(
  registros: { fecha: Date; neto: number }[],
  ahora: Date,
): NetoSemana[] {
  const diaIso = ahora.getDay() === 0 ? 7 : ahora.getDay();
  const lunesActual = dia(ahora, 1 - diaIso);

  const semanas: NetoSemana[] = Array.from({ length: SEMANAS_GRAFICA }, (_, i) => ({
    inicio: dia(lunesActual, -7 * (SEMANAS_GRAFICA - 1 - i)),
    neto: 0,
    jornadas: 0,
  }));

  const desde = semanas[0].inicio.getTime();
  const hasta = dia(lunesActual, 7).getTime();

  for (const registro of registros) {
    const t = dia(registro.fecha, 0).getTime();
    if (t < desde || t >= hasta) {
      continue;
    }
    const semana = semanas.findLast((s) => s.inicio.getTime() <= t);
    if (semana) {
      semana.neto += registro.neto;
      semana.jornadas += 1;
    }
  }

  return semanas;
}
