import type { Metadata } from 'next';
import Link from 'next/link';

import { ActivarPro } from '@/components/pro/activar-pro';
import { auth } from '@/lib/auth';
import { getAccesoPro } from '@/lib/billing/acceso-usuario';
import { messages } from '@/lib/i18n/messages';

export const instant = false;

export const metadata: Metadata = {
  title: `${messages.plan.pro.title} · ${messages.app.title}`,
};

const copy = messages.plan.pro;

// next is URL-encoded once here; T8 decodes and validates it on login/register.
const AUTO_NEXT = '/pro%3Fauto%3D1';

export default async function ProPage({
  searchParams,
}: {
  searchParams: Promise<{ auto?: string }>;
}) {
  const [session, params] = await Promise.all([auth(), searchParams]);
  const userId = session?.user?.id;
  const acceso = userId ? await getAccesoPro(userId) : null;

  return (
    <main className="px-5 pb-16 pt-8">
      <div className="mx-auto max-w-md space-y-6">
        <Link href="/" className="inline-flex items-center gap-2 text-lg font-semibold text-fg">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-gain" />
          {messages.app.title}
        </Link>

        <header>
          <h1 className="text-4xl font-extrabold tracking-tight text-fg">{copy.title}</h1>
          <p className="mt-2 text-base text-muted">{copy.subtitle}</p>
        </header>

        <ul className="space-y-3 rounded-3xl border border-line bg-surface p-5 shadow-sm">
          {copy.benefits.map((benefit) => (
            <li key={benefit} className="flex items-start gap-3 text-base font-medium text-fg">
              <span aria-hidden="true" className="mt-0.5 font-bold text-gain">
                ✓
              </span>
              {benefit}
            </li>
          ))}
        </ul>

        <p className="text-center text-lg font-bold text-fg">{copy.price}</p>

        {acceso?.isPro ? (
          <section className="space-y-3 rounded-3xl border border-gain/30 bg-gain-soft p-5 text-center">
            <h2 className="text-xl font-bold text-gain">{copy.alreadyProTitle}</h2>
            <p className="text-base text-fg">{copy.alreadyProBody}</p>
            <Link
              href="/dashboard/cuenta"
              className="flex min-h-14 items-center justify-center rounded-2xl bg-gain px-5 py-4 text-lg font-bold text-white"
            >
              {copy.manage}
            </Link>
          </section>
        ) : userId ? (
          <div className="space-y-3">
            <ActivarPro autoStart={params.auto === '1'} />
            <Link
              href="/dashboard"
              className="flex min-h-12 w-full items-center justify-center rounded-2xl border border-line-strong bg-surface px-5 py-3 text-base font-semibold text-fg"
            >
              {copy.continueFree}
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <Link
              href={`/registro?next=${AUTO_NEXT}`}
              className="flex min-h-14 w-full items-center justify-center rounded-2xl bg-gain px-5 py-4 text-lg font-bold text-white shadow-sm"
            >
              {copy.cta}
            </Link>
            <Link
              href={`/login?next=${AUTO_NEXT}`}
              className="flex min-h-12 w-full items-center justify-center rounded-2xl border border-line-strong bg-surface px-5 py-3 text-base font-semibold text-fg"
            >
              {copy.haveAccount}
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
