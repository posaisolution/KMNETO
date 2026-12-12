// Versioned: a choice stored under an older key (e.g. the /excel-only one) is ignored.
export const CONSENT_KEY = 'kmneto.consent.v2';

export type Consent = 'accepted' | 'rejected';

const listeners = new Set<() => void>();

// Used only when the browser refuses to store the choice (some in-app browsers).
let storageBroken = false;
let memory: Consent | null = null;

export function readConsent(): Consent | null {
  if (storageBroken) return memory;

  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === 'accepted' || value === 'rejected' ? value : null;
  } catch {
    return memory;
  }
}

export function saveConsent(value: Consent): void {
  memory = value;

  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch {
    storageBroken = true;
  }

  listeners.forEach((listener) => listener());
}

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}
