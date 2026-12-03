import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';
import { auth } from '@/lib/auth';
import { messages } from '@/lib/i18n/messages';
import { safeNextPath } from '@/lib/safe-next-path';

export const instant = false;

export const metadata: Metadata = {
  title: `${messages.auth.login.title} · ${messages.app.title}`,
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string; next?: string | string[] }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next, '') || undefined;

  const session = await auth();
  if (session?.user?.id) redirect(next ?? '/dashboard');

  return (
    <AuthShell title={messages.auth.login.title} subtitle={messages.auth.login.subtitle}>
      <LoginForm
        resetDone={params.reset === '1'}
        next={next}
      />
    </AuthShell>
  );
}
