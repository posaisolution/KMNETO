import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';

import { StickyBuyBar } from './sticky-buy-bar';

type Entry = { isIntersecting: boolean; boundingClientRect: { top: number } };

let notify: (entries: Entry[]) => void;

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: Entry[]) => void) {
        notify = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderBar() {
  render(
    <>
      <div id="hero" />
      <StickyBuyBar heroId="hero">Comprar</StickyBuyBar>
    </>,
  );
}

describe('StickyBuyBar', () => {
  it('stays hidden while the hero is on screen', () => {
    renderBar();
    act(() => notify([{ isIntersecting: true, boundingClientRect: { top: 0 } }]));

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('appears after scrolling past the hero and hides again on the way back', () => {
    renderBar();

    act(() => notify([{ isIntersecting: false, boundingClientRect: { top: -900 } }]));
    expect(screen.getByRole('link', { name: 'Comprar' })).toBeInTheDocument();

    act(() => notify([{ isIntersecting: true, boundingClientRect: { top: -100 } }]));
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
