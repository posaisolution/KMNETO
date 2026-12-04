import Link from 'next/link';

import { messages } from '@/lib/i18n/messages';

interface ProLockProps {
  title?: string;
  body?: string;
  /** What Pro includes, listed under the title. */
  items?: readonly string[];
}

/** Reusable locked-feature card with a CTA to the Pro screen. Server-safe. */
export function ProLock({ title, body, items }: ProLockProps) {
  return (
    <section className="rounded-3xl border border-dashed border-line-strong bg-surface p-6 text-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="mx-auto h-8 w-8 text-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
      {title ? <h2 className="mt-3 text-base font-semibold text-fg">{title}</h2> : null}
      {body ? <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p> : null}
      {items ? (
        <ul className="mt-3 space-y-2 text-left text-sm text-fg">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-3">
              <span aria-hidden="true" className="font-bold text-gain">
                ✓
              </span>
              {item}
            </li>
          ))}
        </ul>
      ) : null}
      <Link
        href="/pro"
        className="mt-5 inline-block rounded-2xl bg-gain px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
      >
        {messages.plan.lock.cta}
      </Link>
    </section>
  );
}
