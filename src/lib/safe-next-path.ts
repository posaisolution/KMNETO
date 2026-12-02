const MAX_LENGTH = 200;
const MAX_DECODE_PASSES = 3;
function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f) || code === 0x2028 || code === 0x2029) {
      return true;
    }
  }
  return false;
}

function isSafeForm(value: string): boolean {
  if (!value.startsWith('/')) return false;
  if (value.startsWith('//') || value.startsWith('/\\')) return false;
  if (value.includes('\\')) return false;
  if (hasControlChars(value)) return false;
  return true;
}

/**
 * Accepts only same-origin relative paths (optionally with a query string).
 * Every percent-decoded form is checked too, so encoded or double-encoded
 * bypasses ("%2f%2f", "%5c", "%252f") fall back instead of passing through.
 * Returns the original input when safe, otherwise `fallback`.
 */
export function safeNextPath(input: unknown, fallback = '/dashboard'): string {
  if (typeof input !== 'string') return fallback;
  if (input.length === 0 || input.length > MAX_LENGTH) return fallback;

  let current = input;
  for (let pass = 0; pass <= MAX_DECODE_PASSES; pass += 1) {
    if (!isSafeForm(current)) return fallback;

    let decoded: string;
    try {
      decoded = decodeURIComponent(current);
    } catch {
      return fallback;
    }
    if (decoded === current) return input;
    current = decoded;
  }

  // Still changing after several passes: treat as hostile.
  return fallback;
}

/** Builds `path?next=<encoded>` when `next` is a safe path, else the bare `path`. */
export function appendNext(path: string, next: unknown): string {
  const safe = safeNextPath(next, '');
  return safe ? `${path}?next=${encodeURIComponent(safe)}` : path;
}
