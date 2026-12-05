import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ID = '1235899107142017';
const SCRIPT = 'script[src="https://connect.facebook.net/en_US/fbevents.js"]';

async function load() {
  vi.resetModules();
  return import('./pixel');
}

const calls = () => (window.fbq?.queue ?? []).map((args) => Array.from(args as ArrayLike<unknown>));

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_META_PIXEL_ID', ID);
  window.history.replaceState(null, '', '/excel');
});

afterEach(() => {
  vi.unstubAllEnvs();
  document.querySelectorAll(SCRIPT).forEach((s) => s.remove());
  delete window.fbq;
  delete window._fbq;
});

describe('Meta pixel', () => {
  it.each(['', 'abc', '123a', ' 123'])('treats %j as no pixel', async (value) => {
    vi.stubEnv('NEXT_PUBLIC_META_PIXEL_ID', value);
    const pixel = await load();

    expect(pixel.pixelId()).toBeNull();
    pixel.startPixel();
    expect(document.querySelector(SCRIPT)).toBeNull();
  });

  it('requests the script once and sends PageView only after it loads', async () => {
    const pixel = await load();

    pixel.startPixel();
    pixel.startPixel();

    expect(document.querySelectorAll(SCRIPT)).toHaveLength(1);
    expect(calls()).toEqual([]);

    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));

    expect(window.fbq?.disablePushState).toBe(true);
    expect(calls()).toEqual([
      ['set', 'autoConfig', false, ID],
      ['init', ID],
      ['consent', 'grant'],
      ['trackSingle', ID, 'PageView'],
    ]);
  });

  it('sends InitiateCheckout with no extra data while active', async () => {
    const pixel = await load();
    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));

    pixel.trackCheckout();

    expect(calls().at(-1)).toEqual(['trackSingle', ID, 'InitiateCheckout']);
  });

  it('sends nothing once stopped, and revokes consent', async () => {
    const pixel = await load();
    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));
    pixel.stopPixel();
    const sent = calls().length;

    pixel.trackCheckout();

    expect(calls()).toHaveLength(sent);
    expect(calls().at(-1)).toEqual(['consent', 'revoke']);
  });

  it('sends nothing if the visitor left /excel before the script loaded', async () => {
    const pixel = await load();
    pixel.startPixel();
    window.history.replaceState(null, '', '/calculadora');

    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));
    pixel.trackCheckout();

    expect(calls()).toEqual([]);
  });

  it('grants again and counts a new PageView when /excel is shown again', async () => {
    const pixel = await load();
    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));
    pixel.stopPixel();

    pixel.startPixel();

    expect(calls().slice(-2)).toEqual([
      ['consent', 'grant'],
      ['trackSingle', ID, 'PageView'],
    ]);
    expect(calls().filter((c) => c[0] === 'init')).toHaveLength(1);
  });
});
