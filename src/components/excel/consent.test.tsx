import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import { CONSENT_KEY } from '@/lib/excel/consent';
import { excelMessages } from '@/lib/i18n/excel';

import { ConsentBanner, ConsentSettings } from './consent';
import { MetaPixel } from './meta-pixel';

const SCRIPT = 'script[src="https://connect.facebook.net/en_US/fbevents.js"]';
const t = excelMessages.consent;
const button = (name: string) => screen.getByRole('button', { name });

function renderAll() {
  return render(
    <>
      <ConsentBanner />
      <MetaPixel />
      <ConsentSettings />
    </>,
  );
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_META_PIXEL_ID', '1235899107142017');
  window.history.replaceState(null, '', '/excel');
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  document.querySelectorAll(SCRIPT).forEach((s) => s.remove());
  delete window.fbq;
  delete window._fbq;
});

describe('/excel consent', () => {
  it('offers two equally styled choices, links the notice and loads nothing yet', () => {
    renderAll();

    expect(button(t.accept).className).toBe(button(t.reject).className);
    expect(screen.getByRole('link', { name: t.privacy })).toHaveAttribute('href', '/privacidad');
    expect(document.querySelector(SCRIPT)).toBeNull();
  });

  it('keeps the banner in the page flow so it cannot cover the sticky buy bar', () => {
    renderAll();

    const banner = screen.getByRole('region', { name: t.title });
    expect(banner.className).not.toMatch(/\b(fixed|sticky|absolute)\b/);
  });

  it('remembers a rejection and never requests the script', () => {
    renderAll();

    fireEvent.click(button(t.reject));

    expect(window.localStorage.getItem(CONSENT_KEY)).toBe('rejected');
    expect(screen.queryByRole('region', { name: t.title })).not.toBeInTheDocument();
    expect(document.querySelector(SCRIPT)).toBeNull();
  });

  it('requests the script only after accepting', () => {
    renderAll();

    fireEvent.click(button(t.accept));

    expect(window.localStorage.getItem(CONSENT_KEY)).toBe('accepted');
    expect(document.querySelector(SCRIPT)).not.toBeNull();
  });

  it('lets the visitor withdraw from the footer and clears the Meta cookies', () => {
    renderAll();
    fireEvent.click(button(t.accept));
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));
    document.cookie = '_fbp=fb.1.2.3; path=/';

    fireEvent.click(button(t.change));
    fireEvent.click(button(t.reject));

    expect(window.localStorage.getItem(CONSENT_KEY)).toBe('rejected');
    expect(document.cookie).not.toContain('_fbp');
    const last = window.fbq!.queue!.at(-1) as unknown[];
    expect(Array.from(last)).toEqual(['consent', 'revoke']);
  });

  it('shows nothing at all without a valid pixel id', () => {
    vi.stubEnv('NEXT_PUBLIC_META_PIXEL_ID', '');
    window.localStorage.setItem(CONSENT_KEY, 'accepted');

    const { container } = renderAll();

    expect(container).toBeEmptyDOMElement();
    expect(document.querySelector(SCRIPT)).toBeNull();
  });

  it.each(['/', '/excel'])('revokes consent when the page unmounts (%s)', (path) => {
    window.history.replaceState(null, '', path);
    window.localStorage.setItem(CONSENT_KEY, 'accepted');
    const { unmount } = render(<MetaPixel />);
    document.querySelector(SCRIPT)!.dispatchEvent(new Event('load'));

    unmount();

    const last = window.fbq!.queue!.at(-1) as unknown[];
    expect(Array.from(last)).toEqual(['consent', 'revoke']);
  });

  it('ignores a choice saved under the old /excel key and asks again', () => {
    window.localStorage.setItem('kmneto.excel.consent', 'accepted');

    renderAll();

    expect(screen.getByRole('region', { name: t.title })).toBeInTheDocument();
    expect(document.querySelector(SCRIPT)).toBeNull();
  });
});
