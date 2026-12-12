import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

import { messages } from '@/lib/i18n/messages';

import { WhatsAppButton } from './whatsapp-button';

const t = messages.whatsapp;
// Clearly fake number.
const FAKE = '525500000000';

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

function enable(extra: Record<string, string> = {}) {
  vi.stubEnv('NEXT_PUBLIC_WHATSAPP_NUMBER', FAKE);
  vi.stubEnv('NEXT_PUBLIC_WHATSAPP_ENABLED', '');
  for (const [k, v] of Object.entries(extra)) vi.stubEnv(k, v);
}

describe('WhatsAppButton above a sticky bar', () => {
  it('lifts the button on mobile only when sobreBarra is set', () => {
    enable();
    const { rerender } = render(<WhatsAppButton contexto="app" />);
    expect(screen.getByRole('link', { name: t.ariaLabel }).className).not.toContain('6rem');

    rerender(<WhatsAppButton contexto="app" sobreBarra />);
    const lifted = screen.getByRole('link', { name: t.ariaLabel }).className;
    expect(lifted).toContain('bottom-[calc(6rem+env(safe-area-inset-bottom))]');
    expect(lifted).toContain('md:bottom-[calc(1.5rem+env(safe-area-inset-bottom))]');
  });
});

describe('WhatsAppButton', () => {
  it('renders nothing without a number', () => {
    vi.stubEnv('NEXT_PUBLIC_WHATSAPP_NUMBER', '');
    const { container } = render(<WhatsAppButton contexto="app" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing with an invalid number', () => {
    enable({ NEXT_PUBLIC_WHATSAPP_NUMBER: '12ab' });
    const { container } = render(<WhatsAppButton contexto="app" />);
    expect(container).toBeEmptyDOMElement();
  });

  it.each(['false', '0', 'FALSE'])('renders nothing when ENABLED=%s', (v) => {
    enable({ NEXT_PUBLIC_WHATSAPP_ENABLED: v });
    const { container } = render(<WhatsAppButton contexto="app" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('prefills the app message', () => {
    enable();
    render(<WhatsAppButton contexto="app" />);
    expect(t.mensajeApp).toBe('Hola, soy usuario de KmNeto y tengo una duda');
    expect(screen.getByRole('link', { name: t.ariaLabel })).toHaveAttribute(
      'href',
      `https://wa.me/${FAKE}?text=${encodeURIComponent(t.mensajeApp)}`,
    );
  });

  it('prefills the excel message', () => {
    enable();
    render(<WhatsAppButton contexto="excel" />);
    expect(t.mensajeExcel).toBe('Hola, tengo una duda sobre el Excel de KmNeto');
    expect(screen.getByRole('link', { name: t.ariaLabel })).toHaveAttribute(
      'href',
      `https://wa.me/${FAKE}?text=${encodeURIComponent(t.mensajeExcel)}`,
    );
  });

  it('opens in a new tab safely and hides the decorative icon', () => {
    enable();
    render(<WhatsAppButton contexto="app" />);
    const link = screen.getByRole('link', { name: t.ariaLabel });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('is a fixed, large tap target below the sticky bar layer, honoring the safe area', () => {
    enable();
    render(<WhatsAppButton contexto="app" />);
    const cls = screen.getByRole('link', { name: t.ariaLabel }).className;
    expect(cls).toContain('fixed');
    expect(cls).toContain('right-4');
    expect(cls).toContain('h-14');
    expect(cls).toContain('w-14');
    expect(cls).toContain('z-40');
    expect(cls).toContain('env(safe-area-inset-bottom)');
    expect(cls).not.toMatch(/\bz-50\b/);
  });

  it('sits above the mobile sticky buy bar on excel and at the normal offset from md up', () => {
    enable();
    render(<WhatsAppButton contexto="excel" />);
    const cls = screen.getByRole('link', { name: t.ariaLabel }).className;
    expect(cls).toContain('bottom-[calc(6rem+env(safe-area-inset-bottom))]');
    expect(cls).toContain('md:bottom-[calc(1.5rem+env(safe-area-inset-bottom))]');
  });

  it('uses the normal offset everywhere else', () => {
    enable();
    render(<WhatsAppButton contexto="app" />);
    const cls = screen.getByRole('link', { name: t.ariaLabel }).className;
    expect(cls).toContain('bottom-[calc(1.5rem+env(safe-area-inset-bottom))]');
    expect(cls).not.toContain('6rem');
  });
});
