import { afterEach, describe, expect, it } from 'vitest';

import { CONSENT_KEY, readConsent, saveConsent } from './consent';

afterEach(() => window.localStorage.clear());

describe('consent storage key', () => {
  it('is versioned and not tied to the /excel page', () => {
    expect(CONSENT_KEY).toBe('kmneto.consent.v2');
    expect(CONSENT_KEY).not.toContain('excel');
  });

  it.each(['accepted', 'rejected'])('ignores a %s choice stored under the old key', (value) => {
    window.localStorage.setItem('kmneto.excel.consent', value);

    expect(readConsent()).toBeNull();
  });

  it('reads back a choice saved under the new key', () => {
    saveConsent('accepted');

    expect(window.localStorage.getItem('kmneto.consent.v2')).toBe('accepted');
    expect(readConsent()).toBe('accepted');
  });
});
