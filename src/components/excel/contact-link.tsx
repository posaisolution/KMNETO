'use client';

import { trackContact } from '@/lib/excel/pixel';

/** The one mailto link used on /excel; its click is reported through the consent-gated pixel. */
export function ContactLink({ email, className }: { email: string; className: string }) {
  return (
    <a href={`mailto:${email}`} onClick={trackContact} className={className}>
      {email}
    </a>
  );
}
