import { PLATAFORMAS, type PlataformaValor } from '../plataforma';

/** Platforms that take part in the comparison, in the fixed display/tie-break order. */
const COMPARABLES = PLATAFORMAS.filter(
  (plataforma): plataforma is Exclude<PlataformaValor, 'VARIAS'> => plataforma !== 'VARIAS',
);

export type PlataformaComparable = (typeof COMPARABLES)[number];

/** One saved jornada, already calculated (neto comes from the calc engine). */
export type RegistroPlataforma = {
  plataforma: PlataformaValor | null;
  neto: number;
  viajes: number;
  km: number;
  /** Hours connected, only when the jornada captured them. */
  horas: number | null;
};

export type ResumenPlataforma = {
  plataforma: PlataformaComparable;
  jornadas: number;
  neto: number;
  viajes: number;
  km: number;
  /** Sum of captured hours; null when no jornada captured any. */
  horas: number | null;
  netoPorHora: number | null;
  netoPorViaje: number | null;
  netoPorKm: number | null;
};

export type ComparacionPlataformas = {
  /** Platforms with at least one jornada, in fixed order. */
  plataformas: ResumenPlataforma[];
  /** true when at least two platforms have data. */
  comparable: boolean;
  /** Highest net per hour; null when not comparable or no platform has hours. */
  mejor: PlataformaComparable | null;
};

function horasValidas(horas: number | null): number | null {
  return horas !== null && horas > 0 ? horas : null;
}

function resumirPlataforma(
  plataforma: PlataformaComparable,
  registros: RegistroPlataforma[],
): ResumenPlataforma {
  let neto = 0;
  let viajes = 0;
  let km = 0;
  let horas = 0;
  let netoConHoras = 0;
  let conHoras = 0;

  for (const registro of registros) {
    neto += registro.neto;
    viajes += registro.viajes;
    km += registro.km;

    const horasRegistro = horasValidas(registro.horas);
    if (horasRegistro !== null) {
      horas += horasRegistro;
      netoConHoras += registro.neto;
      conHoras += 1;
    }
  }

  return {
    plataforma,
    jornadas: registros.length,
    neto,
    viajes,
    km,
    horas: conHoras === 0 ? null : horas,
    // Same rule as the Métricas summary: jornadas without hours would inflate the average.
    netoPorHora: conHoras === 0 ? null : netoConHoras / horas,
    netoPorViaje: viajes === 0 ? null : neto / viajes,
    netoPorKm: km === 0 ? null : neto / km,
  };
}

/**
 * Compares platforms using SUMMED totals per platform (never an average of
 * per-jornada ratios). "Varias" and jornadas without platform are excluded.
 * Best = highest net per hour; ties resolve by the fixed platform order.
 */
export function compararPlataformas(registros: RegistroPlataforma[]): ComparacionPlataformas {
  const plataformas = COMPARABLES.flatMap((plataforma) => {
    const propios = registros.filter((registro) => registro.plataforma === plataforma);
    return propios.length === 0 ? [] : [resumirPlataforma(plataforma, propios)];
  });

  const comparable = plataformas.length >= 2;

  let mejor: ResumenPlataforma | null = null;
  if (comparable) {
    for (const resumen of plataformas) {
      if (resumen.netoPorHora === null) {
        continue;
      }
      if (mejor === null || resumen.netoPorHora > (mejor.netoPorHora ?? -Infinity)) {
        mejor = resumen;
      }
    }
  }

  return { plataformas, comparable, mejor: mejor?.plataforma ?? null };
}
