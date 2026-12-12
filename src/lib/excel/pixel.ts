/**
 * Meta Pixel for the main landing (/) and the /excel sales page only. Nothing
 * here runs unless the visitor accepted, and no event is sent from any other route.
 */
const SCRIPT_URL = 'https://connect.facebook.net/en_US/fbevents.js';
// Strict allow-list: never "every route".
const PIXEL_ROUTES: readonly string[] = ['/', '/excel'];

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
// Section views seen while the script was still loading; sent after PageView.
let pending: Array<() => void> = [];
const seenSections = new Set<string>();
let videoReported = false;

/** Which buy button was clicked. Only this label is sent, never visitor data. */
export type BuyPlacement = 'hero' | 'price-top' | 'sticky' | 'price-bottom' | 'bottom';
export type SectionName =
  // /excel
  | 'price-top'
  | 'video'
  | 'guarantee'
  | 'about'
  | 'faq'
  | 'bottom'
  // main landing (/)
  | 'que-es'
  | 'como-funciona'
  | 'preguntas'
  | 'confianza';
/** Which calculator button was clicked on the main landing. Only this label is sent. */
export type CalculatorPlacement = 'hero' | 'sticky' | 'bottom';

export function pixelId(): string | null {
  // Referenced literally so Next.js can inline it at build time.
  const id = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? '';
  return /^\d+$/.test(id) ? id : null;
}

function canSend(): boolean {
  return active && PIXEL_ROUTES.includes(window.location.pathname);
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

  const queued = pending;
  pending = [];
  queued.forEach((send) => send());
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
  pending = [];
  if (window.fbq && window.fbq === initialized) window.fbq('consent', 'revoke');
}

function sendNow(send: (fbq: Fbq, id: string) => void): boolean {
  const id = pixelId();
  if (!id || !window.fbq || window.fbq !== initialized || !canSend()) return false;

  send(window.fbq, id);
  return true;
}

export function trackCheckout(button: BuyPlacement): void {
  sendNow((fbq, id) => fbq('trackSingle', id, 'InitiateCheckout', { button }));
}

/** Once per section and page load; held until the pixel is ready if it is still loading. */
export function trackSection(section: SectionName): void {
  if (!active || !pixelId() || !canSend() || seenSections.has(section)) return;
  seenSections.add(section);

  const send = () =>
    sendNow((fbq, id) => fbq('trackSingleCustom', id, 'SectionView', { section }));
  if (!send()) pending.push(send);
}

/** Once per page load, when the demo video starts playing. Sends no data about the visitor. */
export function trackVideo(): void {
  if (!active || !pixelId() || !canSend() || videoReported) return;
  videoReported = true;

  const send = () => sendNow((fbq, id) => fbq('trackSingleCustom', id, 'VideoPlay'));
  if (!send()) pending.push(send);
}

export function trackCalculator(placement: CalculatorPlacement): void {
  sendNow((fbq, id) => fbq('trackSingleCustom', id, 'CalculatorClick', { placement }));
}

export function trackContact(): void {
  sendNow((fbq, id) => fbq('trackSingleCustom', id, 'ContactClick'));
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
