import Link from 'next/link';

import type { AvisoPlan } from '@/lib/billing/plan';
import { messages } from '@/lib/i18n/messages';

const copy = messages.plan.avisos;

/** Plan notice for logged-in users. Presentational: the decision is made by avisoPlan(). */
export function PlanBanner({ aviso }: { aviso: AvisoPlan }) {
  if (!aviso) return null;

  const failed = aviso === 'payment-failed';
  const text = failed ? copy.paymentFailed : copy.accessLost;
  const cta = failed ? copy.paymentFailedCta : copy.accessLostCta;
  const href = failed ? '/dashboard/cuenta' : '/pro';

  return (
    <div
      role={failed ? 'alert' : 'status'}
      className={`px-5 py-4 ${
        failed ? 'bg-danger-soft text-danger' : 'bg-gas-soft text-fg'
      } border-b border-line`}
    >
      <div className="mx-auto flex max-w-xl flex-col gap-3">
        <p className="text-base font-semibold">{text}</p>
        <Link
          href={href}
          className="flex min-h-12 items-center justify-center rounded-2xl bg-gain px-5 py-3 text-base font-bold text-white"
        >
          {cta}
        </Link>
      </div>
    </div>
  );
}
