/**
 * Meta Pixel for the /excel sales page only. Nothing here runs unless the
 * visitor accepted, and no event is sent from any other route.
 */
const SCRIPT_URL = 'https://connect.facebook.net/en_US/fbevents.js';
const PIXEL_ROUTE = '/excel';

type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  push?: Fbq;
  loaded?: boolean;
  version?: string;
  disablePushState?: boolean;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

let active = false;
// Tracked per fbq instance, so a fresh instance is configured again.
let loaded: Fbq | undefined;
let initialized: Fbq | undefined;

export function pixelId(): string | null {
  // Referenced literally so Next.js can inline it at build time.
  const id = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? '';
  return /^\d+$/.test(id) ? id : null;
}

function canSend(): boolean {
  return active && window.location.pathname === PIXEL_ROUTE;
}

function sendPageView(id: string): void {
  const fbq = window.fbq;
  if (!fbq || fbq !== loaded || !canSend()) return;

  if (initialized !== fbq) {
    // autoConfig off: no automatic button-click or page-metadata events.
    fbq('set', 'autoConfig', false, id);
    fbq('init', id);
    initialized = fbq;
  }

  fbq('consent', 'grant');
  fbq('trackSingle', id, 'PageView');
}

function requestScript(id: string): void {
  const fbq: Fbq = (...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue?.push(args);
  };
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  // No automatic PageView on client-side navigation.
  fbq.disablePushState = true;
  window.fbq = fbq;
  window._fbq ??= fbq;

  const script = document.createElement('script');
  script.async = true;
  script.src = SCRIPT_URL;
  // Calls are issued after loading: a queued event could otherwise be sent
  // once the visitor is already on another route.
  script.addEventListener('load', () => {
    loaded = fbq;
    sendPageView(id);
  });
  document.head.appendChild(script);
}

export function startPixel(): void {
  const id = pixelId();
  if (!id) return;

  active = true;
  if (window.fbq) sendPageView(id);
  else requestScript(id);
}

export function stopPixel(): void {
  active = false;
  if (window.fbq && window.fbq === initialized) window.fbq('consent', 'revoke');
}

export function trackCheckout(): void {
  const id = pixelId();
  if (!id || !window.fbq || window.fbq !== initialized || !canSend()) return;

  window.fbq('trackSingle', id, 'InitiateCheckout');
}

export function forgetMetaCookies(): void {
  const labels = window.location.hostname.split('.');
  const domains = ['', ...labels.map((_, index) => labels.slice(index).join('.'))];

  for (const name of ['_fbp', '_fbc']) {
    for (const domain of domains) {
      const scope = domain ? `; domain=${domain}` : '';
      document.cookie = `${name}=; Max-Age=0; path=/${scope}`;
    }
  }
}
