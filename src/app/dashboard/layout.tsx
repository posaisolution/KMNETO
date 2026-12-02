import type { ReactNode } from 'react';

import { PlanBanner } from '@/components/plan-banner';
import { auth } from '@/lib/auth';
import { getPlanUsuario } from '@/lib/billing/acceso-usuario';
import { avisoPlan } from '@/lib/billing/plan';
import { env } from '@/lib/env';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  const userId = session?.user?.id;

  let aviso = null;
  if (userId) {
    const plan = await getPlanUsuario(userId);
    aviso = avisoPlan(
      {
        paidUntil: plan.paidUntil,
        subscriptionStatus: plan.status,
        lastPaymentStatus: plan.lastPaymentStatus,
        cancelRequestedAt: plan.cancelRequestedAt,
      },
      new Date(),
      env.PRO_GRACE_DAYS,
    );
  }

  return (
    <>
      <PlanBanner aviso={aviso} />
      {children}
    </>
  );
}
