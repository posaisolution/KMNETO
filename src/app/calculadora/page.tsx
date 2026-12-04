import type { Metadata } from 'next';

import { auth } from '@/lib/auth';
import { getAccesoPro } from '@/lib/billing/acceso-usuario';
import { messages } from '@/lib/i18n/messages';

import CalculadoraClient from './calculadora-client';

export const instant = false;

export const metadata: Metadata = {
  title: `${messages.nav.calcular} · ${messages.app.title}`,
};

export default async function CalculadoraPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const conSesion = Boolean(userId);
  const canSave = userId ? (await getAccesoPro(userId)).isPro : false;

  return (
    <CalculadoraClient
      backHref={conSesion ? '/dashboard' : '/'}
      showHistoryLink={conSesion}
      canSave={canSave}
    />
  );
}
