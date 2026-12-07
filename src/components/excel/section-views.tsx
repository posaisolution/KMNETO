'use client';

import { useEffect } from 'react';

import { trackSection, type SectionName } from '@/lib/excel/pixel';

import { useConsent } from './use-consent';

/**
 * Reports, once each, when the sections below first come on screen.
 * Maps element id to section name. Observes nothing unless the visitor accepted.
 */
export function SectionViews({ sections }: { sections: Readonly<Record<string, SectionName>> }) {
  const consent = useConsent();

  useEffect(() => {
    if (consent !== 'accepted' || !('IntersectionObserver' in window)) return;

    const names = new Map<Element, SectionName>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const name = names.get(entry.target);
        if (!entry.isIntersecting || !name) continue;

        names.delete(entry.target);
        observer.unobserve(entry.target);
        trackSection(name);
      }
    });

    for (const [id, name] of Object.entries(sections)) {
      const element = document.getElementById(id);
      if (!element) continue;

      names.set(element, name);
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, [consent, sections]);

  return null;
}
