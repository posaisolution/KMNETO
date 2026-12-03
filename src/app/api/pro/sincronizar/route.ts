import { NextResponse } from 'next/server';

import { auth } from '@/lib/auth';
import { sincronizarUsuario } from '@/lib/billing/sincronizar';
import { buildSincronizarDeps } from '@/lib/billing/sincronizar-runtime';

const NO_STORE = { 'Cache-Control': 'no-store' } as const;

/** The client may send a preapproval id; it is never used, only compared to the stored one. */
async function readClientPreapprovalId(request: Request): Promise<string | null> {
  try {
    const body: unknown = await request.json();
    if (body && typeof body === 'object') {
      const value = (body as Record<string, unknown>).preapprovalId;
      if (typeof value === 'string') return value;
    }
  } catch {
    // No body or invalid JSON: nothing to compare.
  }
  return null;
}

/** Syncs ONLY the session user's own subscription with Mercado Pago. */
export async function POST(request: Request): Promise<Response> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: NO_STORE });
  }

  try {
    const result = await sincronizarUsuario({
      userId,
      clientPreapprovalId: await readClientPreapprovalId(request),
      deps: buildSincronizarDeps(),
    });

    if (!result.ok) {
      return result.reason === 'not_found'
        ? NextResponse.json({ error: 'unauthorized' }, { status: 401, headers: NO_STORE })
        : NextResponse.json({ error: 'bad_request' }, { status: 400, headers: NO_STORE });
    }

    return NextResponse.json(
      result.syncError ? { ...result.state, syncError: true } : result.state,
      { headers: NO_STORE },
    );
  } catch {
    // Deliberately no details: errors may carry emails or tokens.
    return NextResponse.json({ error: 'unavailable' }, { status: 503, headers: NO_STORE });
  }
}
