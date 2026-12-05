'use client';

import { useSyncExternalStore } from 'react';

import { readConsent, subscribeConsent, type Consent } from '@/lib/excel/consent';

const getServerConsent = () => 'unknown' as const;

/** `unknown` while rendering on the server, `null` while the visitor has not chosen. */
export function useConsent(): Consent | null | 'unknown' {
  return useSyncExternalStore(subscribeConsent, readConsent, getServerConsent);
}
