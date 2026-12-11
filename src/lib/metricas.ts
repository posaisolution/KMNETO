/**
 * Métricas del historial del chofer.
 *
 * Funciones puras: no tocan Prisma ni la UI. Reciben registros ya calculados
 * (neto incluido) para que el motor de cálculo siga siendo la única fuente
 * de verdad de cada período.
 */

export type RegistroDia = {
  /** Fecha con la que se guardó la jornada. */
  fecha: Date;
  neto: number;
  viajes: number;
  km: number;
  /** Horas conectado, solo si la jornada las capturó. */
  horas: number | null;
  /** Identificador de la jornada guardada, para enlazarla. */
  id?: string;
  /** Costo total de la jornada, tal como lo calculó el motor. */
  costoTotal?: number;
  /**
   * true si el registro es de "Una semana": suma en totales y promedios por
   * viaje y por hora, pero no es una jornada.
   */
  esSemana?: boolean;
};

export type Resumen = {
  /** Solo registros de un día. */
  jornadas: number;
  /** Registros semanales incluidos en totales y promedios. */
  semanas: number;
  neto: number;
  viajes: number;
  km: number;
  /** Suma de horas capturadas; null si ninguna jornada las capturó. */
  horas: number | null;
  /** Neto de los días entre días; null si no hay ninguno. */
  netoPorJornada: number | null;
  netoPorViaje: number | null;
  /**
   * Neto entre horas de las jornadas que sí capturaron horas.
   * Mezclar jornadas sin horas inflaría el promedio, así que se excluyen.
   */
  netoPorHora: number | null;
};

export type DiaSemana = {
  /** Día ISO: 1 = lunes … 7 = domingo. */
  dia: number;
  promedioNeto: number;
  jornadas: number;
};

export type EstimacionMeta = {
  meta: number;
  /** Viajes necesarios, redondeados hacia arriba. null si no se puede estimar. */
  viajes: number | null;
  /** Horas necesarias, redondeadas hacia arriba a un decimal. */
  horas: number | null;
  /** true cuando al menos un promedio permite estimar. */
  alcanzable: boolean;
};

const DIA_MS = 24 * 60 * 60 * 1000;
const DIAS_VENTANA = 7;

/** Día calendario en hora local, sin hora ni zona horaria. */
function claveDelDia(fecha: Date): number {
  return Math.round(
    Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()) / DIA_MS,
  );
}

/** Día ISO de la semana: 1 = lunes … 7 = domingo. */
function diaIso(fecha: Date): number {
  const dia = fecha.getDay();
  return dia === 0 ? 7 : dia;
}

function horasValidas(registro: RegistroDia): number | null {
  return registro.horas !== null && registro.horas > 0 ? registro.horas : null;
}

/** Solo los registros de un día: una semana no se puede asignar a una fecha. */
function soloJornadas(registros: RegistroDia[]): RegistroDia[] {
  return registros.filter((registro) => !registro.esSemana);
}

/**
 * Registros de los últimos 7 días contados desde el registro más reciente.
 * Se ancla en el último registro (no en hoy) para que el chofer que captura
 * con retraso siga viendo su semana.
 */
export function ultimaSemana(registros: RegistroDia[]): RegistroDia[] {
  if (registros.length === 0) {
    return [];
  }

  const ancla = Math.max(...registros.map((registro) => claveDelDia(registro.fecha)));

  return registros.filter((registro) => {
    const diferencia = ancla - claveDelDia(registro.fecha);
    return diferencia >= 0 && diferencia < DIAS_VENTANA;
  });
}

export function resumir(registros: RegistroDia[]): Resumen | null {
  if (registros.length === 0) {
    return null;
  }

  let neto = 0;
  let viajes = 0;
  let km = 0;
  let horas = 0;
  let netoConHoras = 0;
  let registrosConHoras = 0;

  for (const registro of registros) {
    neto += registro.neto;
    viajes += registro.viajes;
    km += registro.km;

    const horasRegistro = horasValidas(registro);
    if (horasRegistro !== null) {
      horas += horasRegistro;
      netoConHoras += registro.neto;
      registrosConHoras += 1;
    }
  }

  const jornadas = soloJornadas(registros);
  const netoJornadas = jornadas.reduce((total, registro) => total + registro.neto, 0);

  return {
    jornadas: jornadas.length,
    semanas: registros.length - jornadas.length,
    neto,
    viajes,
    km,
    horas: registrosConHoras === 0 ? null : horas,
    netoPorJornada: jornadas.length === 0 ? null : netoJornadas / jornadas.length,
    netoPorViaje: viajes === 0 ? null : neto / viajes,
    netoPorHora: registrosConHoras === 0 ? null : netoConHoras / horas,
  };
}

/**
 * Promedio de neto por día de la semana, de mejor a peor.
 *
 * Se usa el día en que se guardó la jornada. Desempate determinista:
 * más jornadas primero y luego el día ISO ascendente.
 */
export function mejoresDias(registros: RegistroDia[]): DiaSemana[] {
  const acumulado = new Map<number, { neto: number; jornadas: number }>();

  for (const registro of soloJornadas(registros)) {
    const dia = diaIso(registro.fecha);
    const actual = acumulado.get(dia) ?? { neto: 0, jornadas: 0 };
    acumulado.set(dia, {
      neto: actual.neto + registro.neto,
      jornadas: actual.jornadas + 1,
    });
  }

  return [...acumulado.entries()]
    .map(([dia, { neto, jornadas }]) => ({
      dia,
      promedioNeto: neto / jornadas,
      jornadas,
    }))
    .sort(
      (a, b) =>
        b.promedioNeto - a.promedioNeto ||
        b.jornadas - a.jornadas ||
        a.dia - b.dia,
    );
}

/**
 * true si algún día está fechado el mismo día que un registro semanal o en los
 * 6 anteriores: el total podría contarlo dos veces. La fecha de una semana es
 * la de captura, así que esto solo avisa; no descarta nada.
 */
export function haySemanaSolapada(registros: RegistroDia[]): boolean {
  const dias = soloJornadas(registros).map((registro) => claveDelDia(registro.fecha));

  return registros
    .filter((registro) => registro.esSemana)
    .some((semana) => {
      const fin = claveDelDia(semana.fecha);
      return dias.some((dia) => fin - dia >= 0 && fin - dia < DIAS_VENTANA);
    });
}

/**
 * Estimación de viajes y horas para llegar a una meta semanal, con los
 * promedios del chofer. Con promedios en cero o negativos no hay estimación:
 * manejar más no acercaría a la meta.
 */
export function estimarMeta({
  metaSemanal,
  netoPorViaje,
  netoPorHora,
}: {
  metaSemanal: number;
  netoPorViaje: number | null;
  netoPorHora: number | null;
}): EstimacionMeta {
  const viajes =
    netoPorViaje !== null && netoPorViaje > 0 && metaSemanal > 0
      ? Math.ceil(metaSemanal / netoPorViaje)
      : null;

  const horas =
    netoPorHora !== null && netoPorHora > 0 && metaSemanal > 0
      ? Math.ceil((metaSemanal / netoPorHora) * 10) / 10
      : null;

  return {
    meta: metaSemanal,
    viajes,
    horas,
    alcanzable: viajes !== null || horas !== null,
  };
}

/** Con menos jornadas que estas, el promedio es poco confiable. */
export const JORNADAS_MINIMAS_RETO = 3;

export type EstadoReto = 'sinDatos' | 'sinMargen' | 'estimable';

export type EvaluacionReto = {
  /**
   * - `sinDatos`: no hay promedios.
   * - `sinMargen`: el neto por viaje o por hora es cero o negativo.
   * - `estimable`: hay promedios positivos con los que estimar.
   */
  estado: EstadoReto;
  /** Solo en `estimable` y con una meta válida. */
  estimacion: EstimacionMeta | null;
  pocasJornadas: boolean;
};

/**
 * Decide qué le mostramos al chofer en el reto semanal. Un promedio en cero o
 * negativo no se puede estimar: se explica en vez de mostrar un guion.
 */
export function evaluarReto({
  metaSemanal,
  netoPorViaje,
  netoPorHora,
  jornadas,
  semanas = 0,
}: {
  metaSemanal: number | null;
  netoPorViaje: number | null;
  netoPorHora: number | null;
  jornadas: number;
  /** Registros semanales en la ventana: con uno ya no son pocos datos. */
  semanas?: number;
}): EvaluacionReto {
  const pocasJornadas = semanas === 0 && jornadas < JORNADAS_MINIMAS_RETO;

  if (netoPorViaje === null && netoPorHora === null) {
    return { estado: 'sinDatos', estimacion: null, pocasJornadas };
  }

  const sinMargen =
    (netoPorViaje !== null && netoPorViaje <= 0) ||
    (netoPorHora !== null && netoPorHora <= 0);

  if (sinMargen) {
    return { estado: 'sinMargen', estimacion: null, pocasJornadas };
  }

  const estimacion =
    metaSemanal !== null && Number.isFinite(metaSemanal) && metaSemanal > 0
      ? estimarMeta({ metaSemanal, netoPorViaje, netoPorHora })
      : null;

  return { estado: 'estimable', estimacion, pocasJornadas };
}

/**
 * Jornada con el costo total más alto. En un empate gana la primera de la
 * lista (la página las ordena de más reciente a más antigua).
 */
export function jornadaMasCara(
  registros: RegistroDia[],
): { id: string; costoTotal: number } | null {
  let mejor: { id: string; costoTotal: number } | null = null;

  for (const registro of soloJornadas(registros)) {
    if (registro.id === undefined || registro.costoTotal === undefined) {
      continue;
    }
    if (mejor === null || registro.costoTotal > mejor.costoTotal) {
      mejor = { id: registro.id, costoTotal: registro.costoTotal };
    }
  }

  return mejor;
}

/** Tope de la meta semanal en pesos. */
export const META_SEMANAL_MAXIMA = 100_000;

export type ValidacionMeta =
  | { tipo: 'vacia' }
  | { tipo: 'valida'; valor: number }
  | { tipo: 'invalida'; motivo: 'noNumero' | 'noPositiva' | 'masDelMaximo' };

/**
 * Valida lo que el chofer escribe como meta semanal: solo números positivos,
 * hasta META_SEMANAL_MAXIMA. Vacío no es un error: todavía no hay meta.
 */
export function validarMetaSemanal(texto: string): ValidacionMeta {
  const limpio = texto.trim().replace(/,/g, '');

  if (limpio === '') {
    return { tipo: 'vacia' };
  }

  const valor = Number(limpio);

  if (!Number.isFinite(valor)) {
    return { tipo: 'invalida', motivo: 'noNumero' };
  }
  if (valor <= 0) {
    return { tipo: 'invalida', motivo: 'noPositiva' };
  }
  if (valor > META_SEMANAL_MAXIMA) {
    return { tipo: 'invalida', motivo: 'masDelMaximo' };
  }

  return { tipo: 'valida', valor };
}
