// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { send, envMock } = vi.hoisted(() => ({
  send: vi.fn(),
  envMock: { RESEND_API_KEY: 'test-key', EMAIL_FROM: 'KmNeto <x@y.mx>', APP_URL: 'https://app.test' },
}));

vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
  },
}));
vi.mock('./env', () => ({ env: envMock }));

import {
  buildAccessLostEmailHtml,
  buildPaymentFailedEmailHtml,
  sendAccessLostEmail,
  sendPaymentFailedEmail,
} from './email';

beforeEach(() => {
  send.mockReset();
  send.mockResolvedValue({});
  envMock.RESEND_API_KEY = 'test-key';
});

describe('email templates', () => {
  it('payment failed links to the account page', () => {
    const html = buildPaymentFailedEmailHtml('https://app.test/dashboard/cuenta');
    expect(html).toContain('href="https://app.test/dashboard/cuenta"');
    expect(html).toContain('no se pudo procesar');
  });

  it('access lost links to /pro and says data is kept', () => {
    const html = buildAccessLostEmailHtml('https://app.test/pro');
    expect(html).toContain('href="https://app.test/pro"');
    expect(html).toContain('se conservan');
  });

  it.each([buildPaymentFailedEmailHtml, buildAccessLostEmailHtml])(
    'escapes interpolated urls',
    (build) => {
      const html = build('https://x.test/"><script>alert(1)</script>');
      expect(html).not.toContain('<script>');
      expect(html).toContain('&quot;&gt;&lt;script&gt;');
    },
  );
});

describe('senders', () => {
  it('sendPaymentFailedEmail sends with the account link', async () => {
    await sendPaymentFailedEmail('a@b.mx');
    const arg = send.mock.calls[0][0];
    expect(arg.to).toBe('a@b.mx');
    expect(arg.html).toContain('https://app.test/dashboard/cuenta');
  });

  it('sendAccessLostEmail sends with the /pro link', async () => {
    await sendAccessLostEmail('a@b.mx');
    expect(send.mock.calls[0][0].html).toContain('https://app.test/pro');
  });

  it('never throws when Resend fails', async () => {
    send.mockRejectedValue(new Error('down'));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(sendPaymentFailedEmail('a@b.mx')).resolves.toBeUndefined();
    await expect(sendAccessLostEmail('a@b.mx')).resolves.toBeUndefined();
    spy.mockRestore();
  });

  it('without RESEND_API_KEY only logs and does not send', async () => {
    envMock.RESEND_API_KEY = '';
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await sendAccessLostEmail('a@b.mx');
    expect(send).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
