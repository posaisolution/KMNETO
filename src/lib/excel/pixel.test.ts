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

  it.each(['hero', 'price-top', 'sticky', 'price-bottom', 'bottom'] as const)(
    'sends InitiateCheckout with only the %s button as parameter while active',
    async (button) => {
      const pixel = await load();
      pixel.startPixel();
      document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));

      pixel.trackCheckout(button);

      expect(calls().at(-1)).toEqual(['trackSingle', ID, 'InitiateCheckout', { button }]);
    },
  );

  it('sends each section view once, as a custom event with only the section name', async () => {
    const pixel = await load();
    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));

    pixel.trackSection('faq');
    pixel.trackSection('faq');
    pixel.trackSection('about');

    expect(calls().slice(-2)).toEqual([
      ['trackSingleCustom', ID, 'SectionView', { section: 'faq' }],
      ['trackSingleCustom', ID, 'SectionView', { section: 'about' }],
    ]);
  });

  it('holds a section view seen before the script loaded and sends it after PageView', async () => {
    const pixel = await load();
    pixel.startPixel();

    pixel.trackSection('price-top');
    expect(calls()).toEqual([]);

    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));

    expect(calls().slice(-2)).toEqual([
      ['trackSingle', ID, 'PageView'],
      ['trackSingleCustom', ID, 'SectionView', { section: 'price-top' }],
    ]);
  });

  it('sends the contact click as a custom event with no data', async () => {
    const pixel = await load();
    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));

    pixel.trackContact();

    expect(calls().at(-1)).toEqual(['trackSingleCustom', ID, 'ContactClick']);
  });

  it('sends the video play once per page load, as a custom event with no data', async () => {
    const pixel = await load();
    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));

    pixel.trackVideo();
    pixel.trackVideo();

    expect(calls().filter((c) => c[2] === 'VideoPlay')).toEqual([
      ['trackSingleCustom', ID, 'VideoPlay'],
    ]);
  });

  it('sends no video play without consent, after stopping, or outside /excel', async () => {
    const pixel = await load();
    pixel.trackVideo();
    expect(window.fbq).toBeUndefined();

    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));
    pixel.stopPixel();
    const sent = calls().length;
    pixel.trackVideo();
    window.history.replaceState(null, '', '/calculadora');
    pixel.startPixel();
    pixel.trackVideo();

    expect(calls()).toHaveLength(sent);
  });

  it('sends none of the new events without consent or outside /excel', async () => {
    const pixel = await load();
    pixel.trackSection('faq');
    pixel.trackContact();
    pixel.trackCheckout('hero');
    expect(window.fbq).toBeUndefined();

    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));
    pixel.stopPixel();
    const sent = calls().length;
    pixel.trackSection('bottom');
    pixel.trackContact();
    pixel.trackCheckout('hero');
    window.history.replaceState(null, '', '/calculadora');
    pixel.startPixel();
    pixel.trackContact();

    expect(calls()).toHaveLength(sent);
  });

  it('sends nothing once stopped, and revokes consent', async () => {
    const pixel = await load();
    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));
    pixel.stopPixel();
    const sent = calls().length;

    pixel.trackCheckout('hero');

    expect(calls()).toHaveLength(sent);
    expect(calls().at(-1)).toEqual(['consent', 'revoke']);
  });

  it('sends nothing if the visitor left /excel before the script loaded', async () => {
    const pixel = await load();
    pixel.startPixel();
    window.history.replaceState(null, '', '/calculadora');

    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));
    pixel.trackCheckout('hero');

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

  it.each(['/', '/excel'])('sends PageView and section views on %s', async (path) => {
    window.history.replaceState(null, '', path);
    const pixel = await load();

    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));
    pixel.trackSection('faq');

    expect(calls().slice(-2)).toEqual([
      ['trackSingle', ID, 'PageView'],
      ['trackSingleCustom', ID, 'SectionView', { section: 'faq' }],
    ]);
  });

  it('keeps the query string out of the route check', async () => {
    window.history.replaceState(null, '', '/?utm_source=facebook');
    const pixel = await load();

    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));

    expect(calls().at(-1)).toEqual(['trackSingle', ID, 'PageView']);
  });

  it.each([
    '/calculadora',
    '/dashboard',
    '/login',
    '/registro',
    '/recuperar',
    '/restablecer',
    '/pro',
    '/privacidad',
    '/excel/otra',
    '/excelx',
  ])('sends nothing on %s, even when started', async (path) => {
    window.history.replaceState(null, '', path);
    const pixel = await load();

    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));
    pixel.trackSection('faq');
    pixel.trackContact();
    pixel.trackCheckout('hero');

    expect(calls()).toEqual([]);
  });

  it('stops sending after client-side navigation from / to another route', async () => {
    window.history.replaceState(null, '', '/');
    const pixel = await load();
    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));
    const sent = calls().length;

    window.history.pushState(null, '', '/calculadora');
    pixel.trackSection('faq');
    pixel.trackContact();

    expect(calls()).toHaveLength(sent);
  });

  it.each(['hero', 'sticky', 'bottom'] as const)(
    'sends CalculatorClick with only the %s placement on /',
    async (placement) => {
      window.history.replaceState(null, '', '/');
      const pixel = await load();
      pixel.startPixel();
      document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));

      pixel.trackCalculator(placement);

      expect(calls().at(-1)).toEqual(['trackSingleCustom', ID, 'CalculatorClick', { placement }]);
    },
  );

  it.each(['que-es', 'como-funciona', 'preguntas', 'confianza'] as const)(
    'sends the landing section %s once, with only its name',
    async (section) => {
      window.history.replaceState(null, '', '/');
      const pixel = await load();
      pixel.startPixel();
      document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));

      pixel.trackSection(section);
      pixel.trackSection(section);

      expect(calls().filter((c) => c[2] === 'SectionView')).toEqual([
        ['trackSingleCustom', ID, 'SectionView', { section }],
      ]);
    },
  );

  it('sends no CalculatorClick without consent, after stopping, or off the allow-list', async () => {
    window.history.replaceState(null, '', '/');
    const pixel = await load();
    pixel.trackCalculator('hero');
    expect(window.fbq).toBeUndefined();

    pixel.startPixel();
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));
    pixel.stopPixel();
    const sent = calls().length;
    pixel.trackCalculator('hero');
    window.history.replaceState(null, '', '/calculadora');
    pixel.startPixel();
    pixel.trackCalculator('sticky');

    expect(calls()).toHaveLength(sent);
  });
});
