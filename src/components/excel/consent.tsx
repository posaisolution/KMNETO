'use client';

import { useState } from 'react';

import { saveConsent, type Consent } from '@/lib/excel/consent';
import { pixelId } from '@/lib/excel/pixel';
import { excelMessages } from '@/lib/i18n/excel';

import { useConsent } from './use-consent';

const t = excelMessages.consent;

// One style for both answers: rejecting must be as easy as accepting.
const CHOICE_CLASS =
  'min-h-11 flex-1 cursor-pointer rounded-xl border-2 border-[#0EA5A4] bg-white px-4 py-2 text-base font-bold text-[#0F1E36] hover:bg-slate-100';

function ConsentChoices({ onChoose }: { onChoose?: () => void }) {
  const choose = (value: Consent) => {
    saveConsent(value);
    onChoose?.();
  };

  return (
    <div className="mt-2 flex gap-3">
      <button type="button" className={CHOICE_CLASS} onClick={() => choose('accepted')}>
        {t.accept}
      </button>
      <button type="button" className={CHOICE_CLASS} onClick={() => choose('rejected')}>
        {t.reject}
      </button>
    </div>
  );
}

/** Part of the page flow (not floating), so it never covers the buy buttons. */
export function ConsentBanner() {
  const consent = useConsent();

  if (!pixelId() || consent !== null) return null;

  return (
    <section aria-label={t.title} className="border-b border-slate-200 bg-white px-4 py-2">
      <div className="mx-auto max-w-xl text-center">
        <p className="text-xs leading-snug">
          {t.body}{' '}
          {/* Plain link: a full page load leaves the pixel behind. */}
          <a href="/privacidad" className="font-semibold underline underline-offset-4">
            {t.privacy}
          </a>
        </p>
        <ConsentChoices />
      </div>
    </section>
  );
}

const CHANGE_TONE = {
  onDark: 'text-[#5EEAD4]',
  onLight: 'text-fg',
} as const;

export function ConsentSettings({ tone = 'onDark' }: { tone?: keyof typeof CHANGE_TONE }) {
  const consent = useConsent();
  const [open, setOpen] = useState(false);

  if (!pixelId() || consent === 'unknown') return null;

  return (
    <div className="mx-auto mt-2 max-w-sm">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`cursor-pointer py-2 text-sm font-semibold underline underline-offset-4 ${CHANGE_TONE[tone]}`}
      >
        {t.change}
      </button>
      {open && (
        <>
          {consent && <p className="text-sm">{t.status[consent]}</p>}
          <ConsentChoices onChoose={() => setOpen(false)} />
        </>
      )}
    </div>
  );
}
