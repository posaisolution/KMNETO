import type { PerfilCarro } from './perfil-carro';
import type { SavePerfilCarroInput } from './perfil-carro-schema';

export const CAMPOS_PERFIL = [
  'rentaDia',
  'rentaSemana',
  'rendimientoKmPorLitro',
  'precioLitro',
  'celularDia',
  'celularSemana',
] as const;

export type CampoPerfil = (typeof CAMPOS_PERFIL)[number];
export type ValoresPerfil = Partial<Record<CampoPerfil, string>>;

/** Stored profile -> the strings shown in the form. Nulls stay blank. */
export function perfilAValores(perfil: PerfilCarro | null): {
  esRentado: boolean;
  valores: ValoresPerfil;
} {
  const valores: ValoresPerfil = {};
  if (perfil) {
    for (const campo of CAMPOS_PERFIL) {
      const valor = perfil[campo];
      if (valor !== null) valores[campo] = String(valor);
    }
  }
  return { esRentado: perfil?.esRentado ?? true, valores };
}

function aNumero(texto: string | undefined): number | null {
  const limpio = (texto ?? '').trim().replace(/,/g, '');
  if (limpio === '') return null;
  return Number(limpio);
}

/** Form strings -> the payload of the save action. Blank = null; junk = NaN (rejected by the schema). */
export function valoresAPerfil(
  esRentado: boolean,
  valores: ValoresPerfil,
): SavePerfilCarroInput & Record<CampoPerfil, number | null> {
  return {
    esRentado,
    rentaDia: aNumero(valores.rentaDia),
    rentaSemana: aNumero(valores.rentaSemana),
    rendimientoKmPorLitro: aNumero(valores.rendimientoKmPorLitro),
    precioLitro: aNumero(valores.precioLitro),
    celularDia: aNumero(valores.celularDia),
    celularSemana: aNumero(valores.celularSemana),
  };
}
