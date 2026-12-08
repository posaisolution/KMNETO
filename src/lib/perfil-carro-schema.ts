import { z } from 'zod';

/** Sane upper bound (MXN) for any money field of the car profile. */
export const MAX_DINERO = 100000;
export const MAX_RENDIMIENTO = 50;
export const MAX_PRECIO_LITRO = 100;

const dinero = z.number().finite().min(0).max(MAX_DINERO).nullish();

export const savePerfilCarroSchema = z.object({
  esRentado: z.boolean(),
  rentaDia: dinero,
  rentaSemana: dinero,
  rendimientoKmPorLitro: z.number().finite().gt(0).max(MAX_RENDIMIENTO).nullish(),
  precioLitro: z.number().finite().gt(0).max(MAX_PRECIO_LITRO).nullish(),
  celularDia: dinero,
  celularSemana: dinero,
});

export type SavePerfilCarroInput = z.infer<typeof savePerfilCarroSchema>;
