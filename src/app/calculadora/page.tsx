import type { Metadata } from 'next';

import { getPerfilCarro } from '@/lib/actions/perfil-carro';
import { auth } from '@/lib/auth';
import { getAccesoPro } from '@/lib/billing/acceso-usuario';
import { messages } from '@/lib/i18n/messages';
import { prisma } from '@/lib/prisma';

import CalculadoraClient from './calculadora-client';

export const instant = false;

export const metadata: Metadata = {
  title: `${messages.nav.calcular} · ${messages.app.title}`,
};

// Calculating is free: a failed plan read must never take the calculator down.
async function leerPlan(userId: string) {
  try {
    return { canSave: (await getAccesoPro(userId)).isPro, planUnavailable: false };
  } catch (error) {
    console.error('CalculadoraPage: could not read the plan:', error);
    return { canSave: false, planUnavailable: true };
  }
}

// The default app is a convenience: a failed read must never take the calculator down.
async function leerUltimaPlataforma(userId: string) {
  try {
    const ultima = await prisma.periodo.findFirst({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: { plataforma: true },
    });
    return ultima?.plataforma ?? null;
  } catch (error) {
    console.error('CalculadoraPage: could not read the last platform:', error);
    return null;
  }
}

export default async function CalculadoraPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const conSesion = Boolean(userId);
  const plan = userId ? await leerPlan(userId) : null;
  const plataforma = userId ? await leerUltimaPlataforma(userId) : null;
  // Mi carro solo existe con sesión; sin ella la calculadora gratuita queda igual.
  const perfil = userId ? await getPerfilCarro() : null;

  return (
    <CalculadoraClient
      backHref={conSesion ? '/dashboard' : '/'}
      showHistoryLink={conSesion}
      canSave={plan?.canSave}
      planUnavailable={plan?.planUnavailable}
      initialPlataforma={plataforma}
      miCarro={userId ? { perfil } : undefined}
    />
  );
}
