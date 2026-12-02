import { describe, expect, it } from 'vitest';

import { appendNext, safeNextPath } from './safe-next-path';

describe('safeNextPath', () => {
  it.each([
    ['/pro', '/pro'],
    ['/pro?auto=1', '/pro?auto=1'],
    ['/dashboard/cuenta', '/dashboard/cuenta'],
    ['/dashboard/periodos/abc?x=1&y=2', '/dashboard/periodos/abc?x=1&y=2'],
    ['/pro?q=hello%20world', '/pro?q=hello%20world'],
    ['/pro?redirect=http://example.com', '/pro?redirect=http://example.com'],
  ])('accepts %s', (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    ['protocol-relative', '//evil.com'],
    ['slash-backslash', '/\\evil.com'],
    ['backslash anywhere', '/foo\\bar'],
    ['absolute http', 'http://evil.com'],
    ['absolute https', 'https://evil.com/pro'],
    ['javascript scheme', 'javascript:alert(1)'],
    ['data scheme', 'data:text/html,<script>alert(1)</script>'],
    ['no leading slash', 'pro'],
    ['empty', ''],
    ['leading space', ' /pro'],
    ['leading space then slashes', ' //evil.com'],
    ['newline', '/pro\nSet-Cookie: a=b'],
    ['carriage return', '/pro\rfoo'],
    ['tab prefix trick', '/\t/evil.com'],
    ['null byte', '/pro\u0000'],
    ['encoded double slash', '/%2f/evil.com'],
    ['fully encoded double slash', '%2f%2fevil.com'],
    ['encoded slashes after slash', '/%2fevil.com'],
    ['encoded backslash', '/%5cevil.com'],
    ['uppercase encoded backslash', '/%5Cevil.com'],
    ['double-encoded slash', '/%252fevil.com'],
    ['double-encoded backslash', '/%255cevil.com'],
    ['triple-encoded slash', '/%25252fevil.com'],
    ['encoded newline', '/pro%0d%0aSet-Cookie:a=b'],
    ['malformed encoding', '/pro%E0%A4%A'],
    ['too long', `/${'a'.repeat(300)}`],
  ])('rejects %s', (_label, input) => {
    expect(safeNextPath(input)).toBe('/dashboard');
  });

  it.each([[undefined], [null], [123], [['/pro']], [{}], [['//evil.com', '/pro']]])(
    'falls back for non-string input %j',
    (input) => {
      expect(safeNextPath(input)).toBe('/dashboard');
    },
  );

  it('uses the provided fallback', () => {
    expect(safeNextPath('//evil.com', '/')).toBe('/');
    expect(safeNextPath(undefined, '')).toBe('');
  });
});

describe('appendNext', () => {
  it('returns the bare path when there is no next', () => {
    expect(appendNext('/login', undefined)).toBe('/login');
    expect(appendNext('/login', '')).toBe('/login');
  });

  it('appends an encoded, sanitized next', () => {
    expect(appendNext('/login', '/pro?auto=1')).toBe('/login?next=%2Fpro%3Fauto%3D1');
  });

  it('drops an unsafe next', () => {
    expect(appendNext('/login', '//evil.com')).toBe('/login');
  });
});
