import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { StickyCtaBar } from './sticky-cta-bar';

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;

let callback: Callback | null = null;
const disconnect = vi.fn();

beforeEach(() => {
  callback = null;
  disconnect.mockClear();
  class FakeObserver {
    constructor(cb: Callback) {
      callback = cb;
    }
    observe() {}
    disconnect = disconnect;
  }
  vi.stubGlobal('IntersectionObserver', FakeObserver);
  document.body.innerHTML = '<section id="hero"></section>';
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function scroll(entry: Partial<IntersectionObserverEntry>) {
  act(() => callback?.([entry]));
}

describe('StickyCtaBar', () => {
  it('is hidden while the hero is on screen', () => {
    render(<StickyCtaBar heroId="hero" href="/calculadora" label="Calcular mi ganancia" />);

    expect(screen.queryByRole('link', { name: 'Calcular mi ganancia' })).toBeNull();

    scroll({ isIntersecting: true, boundingClientRect: { top: 10 } as DOMRectReadOnly });

    expect(screen.queryByRole('link', { name: 'Calcular mi ganancia' })).toBeNull();
  });

  it('shows a link to the calculator once the hero is scrolled past', () => {
    render(<StickyCtaBar heroId="hero" href="/calculadora" label="Calcular mi ganancia" />);

    scroll({ isIntersecting: false, boundingClientRect: { top: -50 } as DOMRectReadOnly });

    expect(screen.getByRole('link', { name: 'Calcular mi ganancia' })).toHaveAttribute(
      'href',
      '/calculadora',
    );
  });

  it('stays hidden when the hero is below the viewport', () => {
    render(<StickyCtaBar heroId="hero" href="/calculadora" label="Calcular mi ganancia" />);

    scroll({ isIntersecting: false, boundingClientRect: { top: 900 } as DOMRectReadOnly });

    expect(screen.queryByRole('link', { name: 'Calcular mi ganancia' })).toBeNull();
  });

  it('renders nothing when the hero element is missing', () => {
    document.body.innerHTML = '';
    const { container } = render(
      <StickyCtaBar heroId="hero" href="/calculadora" label="Calcular mi ganancia" />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('is mobile only and stops observing on unmount', () => {
    const { unmount } = render(
      <StickyCtaBar heroId="hero" href="/calculadora" label="Calcular mi ganancia" />,
    );
    scroll({ isIntersecting: false, boundingClientRect: { top: -50 } as DOMRectReadOnly });

    expect(screen.getByTestId('sticky-cta-bar').className).toContain('md:hidden');

    unmount();
    expect(disconnect).toHaveBeenCalled();
  });

  it('reports its click through the optional callback', () => {
    const onClick = vi.fn();
    render(<StickyCtaBar heroId="hero" href="/calculadora" label="Calcular mi ganancia" onClick={onClick} />);
    scroll({ isIntersecting: false, boundingClientRect: { top: -50 } as DOMRectReadOnly });

    fireEvent.click(screen.getByRole('link', { name: 'Calcular mi ganancia' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
