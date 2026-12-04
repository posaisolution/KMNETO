import type { Metadata } from 'next';

import { auth } from '@/lib/auth';
import { getAccesoPro } from '@/lib/billing/acceso-usuario';
import { messages } from '@/lib/i18n/messages';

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

export default async function CalculadoraPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const conSesion = Boolean(userId);
  const plan = userId ? await leerPlan(userId) : null;

  return (
    <CalculadoraClient
      backHref={conSesion ? '/dashboard' : '/'}
      showHistoryLink={conSesion}
      canSave={plan?.canSave}
      planUnavailable={plan?.planUnavailable}
    />
  );
}
