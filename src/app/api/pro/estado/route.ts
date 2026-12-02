import { NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import { getPlanUsuario } from '@/lib/billing/acceso-usuario';

const NO_STORE = { 'Cache-Control': 'no-store' } as const;

/** Billing state of the session user, read from the DB (never the JWT). */
export async function GET(): Promise<Response> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: NO_STORE });
  }

  const plan = await getPlanUsuario(userId);

  return NextResponse.json(
    {
      isPro: plan.isPro,
      subscriptionStatus: plan.status,
      lastPaymentStatus: plan.lastPaymentStatus,
      paidUntil: plan.paidUntil ? plan.paidUntil.toISOString() : null,
    },
    { headers: NO_STORE },
  );
}
