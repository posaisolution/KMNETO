'use client';

import { useEffect } from 'react';

import { forgetMetaCookies, startPixel, stopPixel } from '@/lib/excel/pixel';

import { useConsent } from './use-consent';

export function MetaPixel() {
  const consent = useConsent();

  useEffect(() => {
    if (consent === 'rejected') forgetMetaCookies();
    if (consent !== 'accepted') return;

    startPixel();
    return stopPixel;
  }, [consent]);

  return null;
}
