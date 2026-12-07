'use client';

import { useSyncExternalStore, type ReactNode } from 'react';

import { buildCheckoutUrl, CHECKOUT_URL } from '@/lib/excel/checkout';
import { trackCheckout, type BuyPlacement } from '@/lib/excel/pixel';

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}

const getSearch = () => window.location.search;
const getServerSearch = () => '';

export function BuyButton({
  children,
  placement,
}: {
  children: ReactNode;
  placement: BuyPlacement;
}) {
  const search = useSyncExternalStore(subscribe, getSearch, getServerSearch);

  return (
    <a
      href={buildCheckoutUrl(CHECKOUT_URL, search)}
      onClick={() => trackCheckout(placement)}
      className="flex min-h-14 w-full items-center justify-center rounded-xl bg-[#0EA5A4] px-6 py-4 text-center text-lg font-bold leading-snug text-white shadow-lg transition hover:bg-[#0C9190] focus-visible:outline-3! focus-visible:outline-[#5EEAD4]! sm:w-auto sm:min-w-80"
    >
      {children}
    </a>
  );
}
