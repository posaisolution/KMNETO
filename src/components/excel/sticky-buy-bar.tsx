'use client';

import { useEffect, useState, type ReactNode } from 'react';

import { BuyButton } from './buy-button';

type Props = {
  /** Id of the element that must be scrolled past before the bar shows up. */
  heroId: string;
  children: ReactNode;
};

export function StickyBuyBar({ heroId, children }: Props) {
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
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#0F1E36]/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
      <BuyButton placement="sticky">{children}</BuyButton>
    </div>
  );
}
