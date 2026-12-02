import type { Metadata } from 'next';

import { AuthShell } from '@/components/auth/auth-shell';
import { ForgotForm } from '@/components/auth/forgot-form';
import { messages } from '@/lib/i18n/messages';
import { safeNextPath } from '@/lib/safe-next-path';

export const instant = false;

export const metadata: Metadata = {
  title: `${messages.auth.forgot.title} · ${messages.app.title}`,
};

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;

  return (
    <AuthShell title={messages.auth.forgot.title} subtitle={messages.auth.forgot.subtitle}>
      <ForgotForm next={safeNextPath(params.next, '') || undefined} />
    </AuthShell>
  );
}
