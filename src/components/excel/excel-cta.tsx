'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';

import { messages } from '@/lib/i18n/messages';

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}

const getSearch = () => window.location.search;
const getServerSearch = () => '';

/** Bridge from the free calculator to the Excel sales page, keeping ad parameters. */
export function ExcelCta() {
  const search = useSyncExternalStore(subscribe, getSearch, getServerSearch);
  const { title, description, note, button } = messages.excelCta;

  return (
    <aside className="rounded-3xl border border-gain/30 bg-gain-soft p-6 text-center">
      <h2 className="text-lg font-bold text-fg">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
      <Link
        href={`/excel${search}`}
        className="mt-4 flex min-h-12 w-full items-center justify-center rounded-xl bg-gain px-4 py-3 text-base font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
      >
        {button}
      </Link>
      <p className="mt-2 text-xs font-medium text-muted">{note}</p>
    </aside>
  );
}
