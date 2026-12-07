import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';

import { CONSENT_KEY } from '@/lib/excel/consent';
import { trackSection } from '@/lib/excel/pixel';

import { SectionViews } from './section-views';

vi.mock('@/lib/excel/pixel', () => ({ trackSection: vi.fn() }));

type Entry = { isIntersecting: boolean; target: Element };

let observed: Element[];
let notify: (entries: Entry[]) => void;
let disconnected: number;

beforeEach(() => {
  observed = [];
  disconnected = 0;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: Entry[]) => void) {
        notify = callback;
      }
      observe(element: Element) {
        observed.push(element);
      }
      unobserve() {}
      disconnect() {
        disconnected += 1;
      }
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.mocked(trackSection).mockClear();
  window.localStorage.clear();
});

function renderViews() {
  return render(
    <>
      <div id="a" />
      <div id="b" />
      <SectionViews sections={{ a: 'faq', b: 'bottom' }} />
    </>,
  );
}

describe('SectionViews', () => {
  it.each([null, 'rejected'])('observes nothing while consent is %s', (value) => {
    if (value) window.localStorage.setItem(CONSENT_KEY, value);

    renderViews();

    expect(observed).toEqual([]);
  });

  it('reports each section the first time it is on screen, only once', () => {
    window.localStorage.setItem(CONSENT_KEY, 'accepted');
    renderViews();
    const [a, b] = observed;

    act(() => notify([{ isIntersecting: false, target: a }]));
    expect(trackSection).not.toHaveBeenCalled();

    act(() => notify([{ isIntersecting: true, target: a }]));
    act(() => notify([{ isIntersecting: true, target: a }]));
    act(() => notify([{ isIntersecting: true, target: b }]));

    expect(vi.mocked(trackSection).mock.calls).toEqual([['faq'], ['bottom']]);
  });

  it('stops observing on unmount', () => {
    window.localStorage.setItem(CONSENT_KEY, 'accepted');
    const { unmount } = renderViews();

    unmount();

    expect(disconnected).toBe(1);
  });
});
