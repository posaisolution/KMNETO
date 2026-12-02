import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { ConfirmandoPanel } from '@/components/pro/confirmando-panel';
import { auth } from '@/lib/auth';
import { messages } from '@/lib/i18n/messages';

export const instant = false;

export const metadata: Metadata = {
  title: `${messages.plan.confirmando.title} · ${messages.app.title}`,
};

// Page-level redirect (not the proxy matcher): keeps src/proxy.ts untouched.
export default async function ConfirmandoPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login?next=%2Fpro%2Fconfirmando');

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-sm">
        <ConfirmandoPanel />
      </div>
    </main>
  );
}
