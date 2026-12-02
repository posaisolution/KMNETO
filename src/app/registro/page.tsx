import type { Metadata } from 'next';

import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterForm } from '@/components/auth/register-form';
import { messages } from '@/lib/i18n/messages';
import { safeNextPath } from '@/lib/safe-next-path';

export const instant = false;

export const metadata: Metadata = {
  title: `${messages.auth.register.title} · ${messages.app.title}`,
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;

  return (
    <AuthShell title={messages.auth.register.title} subtitle={messages.auth.register.subtitle}>
      <RegisterForm next={safeNextPath(params.next, '') || undefined} />
    </AuthShell>
  );
}
