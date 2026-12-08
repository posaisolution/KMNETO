/** Car profile as the app uses it (all optional money/fuel fields are null when unset). */
export type PerfilCarro = {
  esRentado: boolean;
  rentaDia: number | null;
  rentaSemana: number | null;
  rendimientoKmPorLitro: number | null;
  precioLitro: number | null;
  celularDia: number | null;
  celularSemana: number | null;
};

export type PeriodoTipo = 'dia' | 'semana';

/** Calculator field keys that a profile can prefill, as the strings the form holds. */
export type PrefillCalculadora = Partial<
  Record<
    'rentaPeriodo' | 'celularRecargasPeriodo' | 'rendimientoKmPorLitro' | 'precioLitro',
    string
  >
>;

/**
 * Profile + period -> calculator prefill. Pure: "dia" reads only the per-day fields and
 * "semana" only the per-week ones; nothing is ever divided or multiplied between them.
 * An own car (esRentado = false) gets no rent prefill. Unset values are omitted.
 */
export function prefillDesdePerfil(perfil: PerfilCarro, periodo: PeriodoTipo): PrefillCalculadora {
  const renta = periodo === 'dia' ? perfil.rentaDia : perfil.rentaSemana;
  const celular = periodo === 'dia' ? perfil.celularDia : perfil.celularSemana;

  const prefill: PrefillCalculadora = {};
  if (perfil.esRentado && renta !== null) prefill.rentaPeriodo = String(renta);
  if (celular !== null) prefill.celularRecargasPeriodo = String(celular);
  if (perfil.rendimientoKmPorLitro !== null) {
    prefill.rendimientoKmPorLitro = String(perfil.rendimientoKmPorLitro);
  }
  if (perfil.precioLitro !== null) prefill.precioLitro = String(perfil.precioLitro);
  return prefill;
}
