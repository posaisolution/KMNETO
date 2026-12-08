import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { MiCarroForm } from '@/components/dashboard/mi-carro-form';
import { getPerfilCarro } from '@/lib/actions/perfil-carro';
import { auth } from '@/lib/auth';
import { messages } from '@/lib/i18n/messages';

export const instant = false;

const copy = messages.miCarro;

export const metadata: Metadata = {
  title: `${copy.title} · ${messages.app.title}`,
};

export default async function MiCarroPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login?next=%2Fdashboard%2Fmi-carro');

  const perfil = await getPerfilCarro();

  return (
    <main className="px-5 pb-16 pt-8">
      <div className="mx-auto max-w-md space-y-6">
        <Link
          href="/dashboard"
          className="text-sm font-medium text-muted underline-offset-2 hover:underline"
        >
          {copy.back}
        </Link>

        <header>
          <h1 className="text-3xl font-extrabold tracking-tight text-fg">{copy.title}</h1>
          <p className="mt-1 text-sm text-muted">{copy.subtitle}</p>
        </header>

        <MiCarroForm perfil={perfil} />
      </div>
    </main>
  );
}
