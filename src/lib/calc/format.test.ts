import { describe, expect, it } from 'vitest';

import { formatearMoneda } from './format';

describe('formatearMoneda', () => {
  it('formats positive amounts with two decimals by default', () => {
    expect(formatearMoneda(1234.5)).toBe('$1,234.50');
  });

  it('puts the minus sign before the currency symbol', () => {
    expect(formatearMoneda(-48.7)).toBe('-$48.70');
    expect(formatearMoneda(-1234.5)).toBe('-$1,234.50');
  });

  it('respects the requested decimals for negative amounts', () => {
    expect(formatearMoneda(-48.7, 0)).toBe('-$49');
    expect(formatearMoneda(-300, 0)).toBe('-$300');
  });

  it('never shows a negative zero', () => {
    expect(formatearMoneda(-0)).toBe('$0.00');
    expect(formatearMoneda(-0.001)).toBe('$0.00');
    expect(formatearMoneda(-0.4, 0)).toBe('$0');
  });

  it('returns a dash for null', () => {
    expect(formatearMoneda(null)).toBe('—');
  });
});
