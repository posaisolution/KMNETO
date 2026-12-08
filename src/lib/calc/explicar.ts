import { redondear } from './format';
import { ResultadoPeriodo } from './types';

export type RubroCosto =
  | 'gasolina'
  | 'renta'
  | 'celularRecargas'
  | 'imprevistos'
  | 'otrosGastos';

/** Fixed order: it also breaks ties between equal costs. */
const RUBROS: RubroCosto[] = [
  'gasolina',
  'renta',
  'celularRecargas',
  'imprevistos',
  'otrosGastos',
];

export type CostoPrincipal = {
  rubro: RubroCosto;
  monto: number;
  /** Share of the total income, not rounded (0.25 = 25%). */
  fraccionIngreso: number;
};

export type EstadoResultado = 'perdida' | 'ganancia' | 'tablas';

export type ExplicacionResultado = {
  estado: EstadoResultado;
  neto: number;
  costoPrincipal: CostoPrincipal | null;
  /** Lowest pay per trip that avoids a loss; null without trips. */
  minimoPorViaje: number | null;
  /** Lowest pay per hour that avoids a loss; null without hours. */
  minimoPorHora: number | null;
  netoPorHora: number | null;
};

/**
 * Largest of the five cost items, as a share of the income. Null when there is
 * no income to compare against or every cost is zero.
 */
export function costoPrincipal(
  resultado: Pick<
    ResultadoPeriodo,
    'gasolina' | 'renta' | 'celularRecargas' | 'imprevistos' | 'otrosGastos' | 'ingresoTotal'
  >
): CostoPrincipal | null {
  if (!(resultado.ingresoTotal > 0)) return null;

  let mayor: { rubro: RubroCosto; monto: number } | null = null;
  for (const rubro of RUBROS) {
    const monto = resultado[rubro];
    if (monto > 0 && (mayor === null || monto > mayor.monto)) {
      mayor = { rubro, monto };
    }
  }

  if (mayor === null) return null;
  return { ...mayor, fraccionIngreso: mayor.monto / resultado.ingresoTotal };
}

/**
 * Plain-language facts behind the result message. Only derives from values the
 * calculation already produced; nothing is rounded here except to decide
 * whether the net shows as zero cents.
 */
export function explicarResultado(resultado: ResultadoPeriodo): ExplicacionResultado {
  const centavos = redondear(resultado.neto, 2);
  const estado: EstadoResultado =
    centavos === 0 ? 'tablas' : resultado.neto < 0 ? 'perdida' : 'ganancia';

  return {
    estado,
    neto: resultado.neto,
    costoPrincipal: costoPrincipal(resultado),
    minimoPorViaje: resultado.puntoEquilibrioViaje,
    minimoPorHora: resultado.puntoEquilibrioHora,
    netoPorHora: resultado.netoPorHora,
  };
}
