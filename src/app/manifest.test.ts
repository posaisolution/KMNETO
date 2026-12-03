import { describe, expect, it } from 'vitest';

import manifest from './manifest';

describe('web app manifest', () => {
  const m = manifest();

  it('opens at /login in standalone mode', () => {
    expect(m.start_url).toBe('/login');
    expect(m.display).toBe('standalone');
    expect(m.scope).toBe('/');
    expect(m.lang).toBe('es-MX');
    expect(m.name).toBe('KmNeto');
    expect(m.short_name).toBe('KmNeto');
  });

  it('declares 192 and 512 icons plus a maskable 512', () => {
    const icons = m.icons ?? [];
    const find = (sizes: string, purpose: string) =>
      icons.find((i) => i.sizes === sizes && i.purpose === purpose);
    expect(find('192x192', 'any')?.type).toBe('image/png');
    expect(find('512x512', 'any')?.type).toBe('image/png');
    expect(find('512x512', 'maskable')?.type).toBe('image/png');
  });

  it('defines theme and background colors', () => {
    expect(m.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(m.background_color).toMatch(/^#[0-9a-f]{6}$/i);
  });
});
