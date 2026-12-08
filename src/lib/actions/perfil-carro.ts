'use server';

import { revalidatePath } from 'next/cache';

import { auth } from '@/lib/auth';
import type { PerfilCarro } from '@/lib/perfil-carro';
import { savePerfilCarroSchema, type SavePerfilCarroInput } from '@/lib/perfil-carro-schema';
import { prisma } from '@/lib/prisma';

export type SavePerfilCarroResult =
  | { ok: true }
  | { ok: false; reason: 'auth' | 'invalid' | 'error' };

const PERFIL_SELECT = {
  esRentado: true,
  rentaDia: true,
  rentaSemana: true,
  rendimientoKmPorLitro: true,
  precioLitro: true,
  celularDia: true,
  celularSemana: true,
} as const;

/** Profile of the signed-in driver, or null (no session, no profile or read error). */
export async function getPerfilCarro(): Promise<PerfilCarro | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  try {
    return await prisma.perfilCarro.findUnique({
      where: { userId },
      select: PERFIL_SELECT,
    });
  } catch (error) {
    console.error('getPerfilCarro failed:', error);
    return null;
  }
}

// Not Pro-gated: the profile stores no history, only the driver's own defaults.
export async function savePerfilCarroAction(
  input: SavePerfilCarroInput,
): Promise<SavePerfilCarroResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, reason: 'auth' };

  const parsed = savePerfilCarroSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: 'invalid' };

  const d = parsed.data;
  const data = {
    esRentado: d.esRentado,
    rentaDia: d.rentaDia ?? null,
    rentaSemana: d.rentaSemana ?? null,
    rendimientoKmPorLitro: d.rendimientoKmPorLitro ?? null,
    precioLitro: d.precioLitro ?? null,
    celularDia: d.celularDia ?? null,
    celularSemana: d.celularSemana ?? null,
  };

  try {
    await prisma.perfilCarro.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  } catch (error) {
    console.error('savePerfilCarroAction failed:', error);
    return { ok: false, reason: 'error' };
  }

  revalidatePath('/dashboard/mi-carro');
  revalidatePath('/calculadora');

  return { ok: true };
}
