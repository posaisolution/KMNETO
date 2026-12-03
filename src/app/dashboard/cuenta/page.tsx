import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { InstallAppButton } from '@/components/install-app-button';
import { CancelarSuscripcion } from '@/components/pro/cancelar-suscripcion';
import { auth } from '@/lib/auth';
import { getPlanUsuario } from '@/lib/billing/acceso-usuario';
import { sincronizarUsuario } from '@/lib/billing/sincronizar';
import { buildSincronizarDeps } from '@/lib/billing/sincronizar-runtime';
import { estadoPlan, puedeCancelar, type PlanUser } from '@/lib/billing/plan';
import { env } from '@/lib/env';
import { formatearFecha } from '@/lib/format-date';
import { messages } from '@/lib/i18n/messages';

export const instant = false;

const copy = messages.plan.cuenta;

export const metadata: Metadata = {
  title: `${copy.title} · ${messages.app.title}`,
};

export default async function CuentaPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login?next=%2Fdashboard%2Fcuenta');

  // Best effort: pick up a cancellation (or payment) made inside Mercado Pago.
  // Throttled and cost-guarded inside sincronizarUsuario; never breaks the page.
  try {
    await sincronizarUsuario({ userId: session.user.id, deps: buildSincronizarDeps() });
  } catch {
    // Render with the stored state.
  }

  // Read after the sync so the fresh state renders.
  const plan = await getPlanUsuario(session.user.id);
  const user: PlanUser = {
    paidUntil: plan.paidUntil,
    subscriptionStatus: plan.status,
    lastPaymentStatus: plan.lastPaymentStatus,
    cancelRequestedAt: plan.cancelRequestedAt,
  };

  const estado = estadoPlan(user, new Date(), env.PRO_GRACE_DAYS);
  const hasta = plan.paidUntil ? formatearFecha(plan.paidUntil) : null;
  const etiqueta =
    estado === 'free'
      ? copy.free
      : estado === 'pro-canceled' && hasta
        ? copy.proCanceled(hasta)
        : copy.pro;

  return (
    <main className="px-5 pb-16 pt-8">
      <div className="mx-auto max-w-md space-y-6">
        <Link href="/dashboard" className="text-sm font-medium text-muted underline-offset-2 hover:underline">
          {copy.backToDashboard}
        </Link>

        <h1 className="text-3xl font-extrabold tracking-tight text-fg">{copy.title}</h1>

        <section className="space-y-3 rounded-3xl border border-line bg-surface p-5 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-dim">
            {copy.planLabel}
          </p>
          <p className="text-2xl font-extrabold text-fg">{etiqueta}</p>
          {estado !== 'free' && hasta ? (
            <p className="text-base text-muted">
              {copy.accessUntil}: <span className="font-semibold text-fg">{hasta}</span>
            </p>
          ) : null}
        </section>

        {estado === 'free' ? (
          <Link
            href="/pro"
            className="flex min-h-14 items-center justify-center rounded-2xl bg-gain px-5 py-4 text-lg font-bold text-white shadow-sm"
          >
            {copy.subscribeCta}
          </Link>
        ) : null}

        <InstallAppButton />

        {puedeCancelar(user) ? <CancelarSuscripcion paidUntilLabel={hasta} /> : null}
      </div>
    </main>
  );
}
