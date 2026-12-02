// @vitest-environment node
import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { verifyWebhookSignature } from './signature';

const SECRET = 'test-secret-value';

function hmac(manifest: string, secret = SECRET): string {
  return createHmac('sha256', secret).update(manifest).digest('hex');
}

describe('verifyWebhookSignature', () => {
  it('accepts a valid signature', () => {
    const v1 = hmac('id:12345;request-id:req-1;ts:1700000000;');
    expect(
      verifyWebhookSignature({
        signatureHeader: `ts=1700000000,v1=${v1}`,
        requestId: 'req-1',
        dataId: '12345',
        secret: SECRET,
      }),
    ).toBe(true);
  });

  it('tolerates spaces and key casing in the header and ignores unknown keys', () => {
    const v1 = hmac('id:12345;request-id:req-1;ts:1700000000;');
    expect(
      verifyWebhookSignature({
        signatureHeader: ` TS = 1700000000 , v0=abc, V1 = ${v1} `,
        requestId: 'req-1',
        dataId: '12345',
        secret: SECRET,
      }),
    ).toBe(true);
  });

  it('rejects an invalid v1', () => {
    expect(
      verifyWebhookSignature({
        signatureHeader: `ts=1700000000,v1=${'0'.repeat(64)}`,
        requestId: 'req-1',
        dataId: '12345',
        secret: SECRET,
      }),
    ).toBe(false);
  });

  it('rejects a v1 of different length without throwing', () => {
    expect(
      verifyWebhookSignature({
        signatureHeader: 'ts=1700000000,v1=abcd',
        requestId: 'req-1',
        dataId: '12345',
        secret: SECRET,
      }),
    ).toBe(false);
  });

  it('rejects a signature made with another secret', () => {
    const v1 = hmac('id:12345;request-id:req-1;ts:1700000000;', 'other-secret');
    expect(
      verifyWebhookSignature({
        signatureHeader: `ts=1700000000,v1=${v1}`,
        requestId: 'req-1',
        dataId: '12345',
        secret: SECRET,
      }),
    ).toBe(false);
  });

  it('rejects a missing or empty header', () => {
    for (const signatureHeader of [null, undefined, '']) {
      expect(
        verifyWebhookSignature({ signatureHeader, requestId: 'r', dataId: '1', secret: SECRET }),
      ).toBe(false);
    }
  });

  it('rejects a malformed ts', () => {
    const v1 = hmac('id:12345;request-id:req-1;ts:abc;');
    expect(
      verifyWebhookSignature({
        signatureHeader: `ts=abc,v1=${v1}`,
        requestId: 'req-1',
        dataId: '12345',
        secret: SECRET,
      }),
    ).toBe(false);
  });

  it('rejects when ts or v1 is absent', () => {
    const v1 = hmac('id:12345;request-id:req-1;');
    expect(
      verifyWebhookSignature({
        signatureHeader: `v1=${v1}`,
        requestId: 'req-1',
        dataId: '12345',
        secret: SECRET,
      }),
    ).toBe(false);
    expect(
      verifyWebhookSignature({
        signatureHeader: 'ts=1700000000',
        requestId: 'req-1',
        dataId: '12345',
        secret: SECRET,
      }),
    ).toBe(false);
  });

  it('rejects when the secret is missing, never skipping validation', () => {
    const v1 = hmac('id:12345;request-id:req-1;ts:1700000000;', '');
    for (const secret of ['', undefined, null]) {
      expect(
        verifyWebhookSignature({
          signatureHeader: `ts=1700000000,v1=${v1}`,
          requestId: 'req-1',
          dataId: '12345',
          secret,
        }),
      ).toBe(false);
    }
  });

  it('omits the request-id pair when it is missing', () => {
    const v1 = hmac('id:12345;ts:1700000000;');
    expect(
      verifyWebhookSignature({
        signatureHeader: `ts=1700000000,v1=${v1}`,
        requestId: null,
        dataId: '12345',
        secret: SECRET,
      }),
    ).toBe(true);
  });

  it('omits the id pair when data.id is missing', () => {
    const v1 = hmac('request-id:req-1;ts:1700000000;');
    expect(
      verifyWebhookSignature({
        signatureHeader: `ts=1700000000,v1=${v1}`,
        requestId: 'req-1',
        dataId: undefined,
        secret: SECRET,
      }),
    ).toBe(true);
  });

  it('accepts a signature built with the lowercased alphanumeric id', () => {
    const v1 = hmac('id:abc123xyz;request-id:req-1;ts:1700000000;');
    expect(
      verifyWebhookSignature({
        signatureHeader: `ts=1700000000,v1=${v1}`,
        requestId: 'req-1',
        dataId: 'ABC123XYZ',
        secret: SECRET,
      }),
    ).toBe(true);
  });

  it('accepts a signature built with the raw (not lowercased) id', () => {
    const v1 = hmac('id:ABC123XYZ;request-id:req-1;ts:1700000000;');
    expect(
      verifyWebhookSignature({
        signatureHeader: `ts=1700000000,v1=${v1}`,
        requestId: 'req-1',
        dataId: 'ABC123XYZ',
        secret: SECRET,
      }),
    ).toBe(true);
  });

  it('rejects when the id differs from the signed one', () => {
    const v1 = hmac('id:12345;request-id:req-1;ts:1700000000;');
    expect(
      verifyWebhookSignature({
        signatureHeader: `ts=1700000000,v1=${v1}`,
        requestId: 'req-1',
        dataId: '99999',
        secret: SECRET,
      }),
    ).toBe(false);
  });
});
