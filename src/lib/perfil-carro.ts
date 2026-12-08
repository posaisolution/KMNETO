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
