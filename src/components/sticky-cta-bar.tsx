'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

type Props = {
  /** Id of the element that must be scrolled past before the bar shows up. */
  heroId: string;
  href: string;
  label: string;
  /** Called when the link is clicked; the bar itself tracks nothing. */
  onClick?: () => void;
};

/**
 * Mobile-only bar pinned to the bottom with one link. It appears once the hero is
 * scrolled past, so the primary action stays one tap away.
 */
export function StickyCtaBar({ heroId, href, label, onClick }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById(heroId);

    if (!hero || !('IntersectionObserver' in window)) {
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(hero);

    return () => observer.disconnect();
  }, [heroId]);

  if (!visible) {
    return null;
  }

  return (
    <div
      data-testid="sticky-cta-bar"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
    >
      <Link
        href={href}
        onClick={onClick}
        className="flex min-h-12 w-full items-center justify-center rounded-xl bg-fg px-6 py-3 text-center font-bold text-white shadow-md"
      >
        {label}
      </Link>
    </div>
  );
}
