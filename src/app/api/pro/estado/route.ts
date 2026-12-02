import { NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import { getPlanUsuario } from '@/lib/billing/acceso-usuario';
import { toEstadoPro } from '@/lib/billing/estado-pro';

const NO_STORE = { 'Cache-Control': 'no-store' } as const;

/** Billing state of the session user, read from the DB (never the JWT). */
export async function GET(): Promise<Response> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: NO_STORE });
  }

  const plan = await getPlanUsuario(userId);

  return NextResponse.json(toEstadoPro(plan), { headers: NO_STORE });
}
