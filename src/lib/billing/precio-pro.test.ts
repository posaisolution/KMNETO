import { afterEach, describe, expect, it, vi } from 'vitest';

import { formatPrecioPro, parsePrecioPro } from './precio-pro';

describe('parsePrecioPro', () => {
  it.each([
    ['149', 149],
    ['199', 199],
    ['99.5', 99.5],
    ['99.50', 99.5],
    [' 179 ', 179],
    ['100000', 100000],
    ['0.01', 0.01],
  ])('accepts %j', (raw, expected) => {
    expect(parsePrecioPro(raw)).toBe(expected);
  });

  it.each([
    undefined,
    '',
    '   ',
    'abc',
    '0',
    '0.00',
    '-5',
    'NaN',
    'Infinity',
    '1e3',
    '1.234',
    '100001',
    '1,5',
    '12abc',
  ])('falls back for %j', (raw) => {
    expect(parsePrecioPro(raw)).toBe(149);
  });

  it('uses a custom fallback', () => {
    expect(parsePrecioPro('abc', 99)).toBe(99);
  });
});

describe('formatPrecioPro', () => {
  it('omits decimals when whole', () => {
    expect(formatPrecioPro(149)).toBe('149');
  });
  it('uses 2 decimals otherwise', () => {
    expect(formatPrecioPro(99.5)).toBe('99.50');
  });
});

describe('PRECIO_PRO_MXN wiring', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  async function load() {
    vi.resetModules();
    const { PRO_PLAN } = await import('@/lib/mercadopago/constants');
    const { messages } = await import('@/lib/i18n/messages');
    const { PRECIO_PRO_MXN } = await import('./precio-pro');
    return { PRO_PLAN, messages, PRECIO_PRO_MXN };
  }

  it('defaults to 149 when unset', async () => {
    vi.stubEnv('NEXT_PUBLIC_PRO_PRICE_MXN', '');
    const { PRO_PLAN, messages, PRECIO_PRO_MXN } = await load();
    expect(PRECIO_PRO_MXN).toBe(149);
    expect(PRO_PLAN.amount).toBe(149);
    expect(messages.plan.pro.price).toBe('$149 MXN al mes · cancela cuando quieras');
    expect(messages.plan.lock.cta).toBe('Activar KmNeto Pro · $149 MXN/mes');
  });

  it('flows the env override to the plan amount and messages', async () => {
    vi.stubEnv('NEXT_PUBLIC_PRO_PRICE_MXN', '199');
    const { PRO_PLAN, messages } = await load();
    expect(PRO_PLAN.amount).toBe(199);
    expect(messages.plan.pro.price).toBe('$199 MXN al mes · cancela cuando quieras');
    expect(messages.plan.lock.cta).toBe('Activar KmNeto Pro · $199 MXN/mes');
  });

  it('formats fractional prices with 2 decimals', async () => {
    vi.stubEnv('NEXT_PUBLIC_PRO_PRICE_MXN', '99.5');
    const { PRO_PLAN, messages } = await load();
    expect(PRO_PLAN.amount).toBe(99.5);
    expect(messages.plan.lock.cta).toBe('Activar KmNeto Pro · $99.50 MXN/mes');
  });

  it('falls back to 149 on an invalid value', async () => {
    vi.stubEnv('NEXT_PUBLIC_PRO_PRICE_MXN', 'abc');
    const { PRO_PLAN, messages } = await load();
    expect(PRO_PLAN.amount).toBe(149);
    expect(messages.plan.pro.price).toContain('$149 MXN');
  });
});
