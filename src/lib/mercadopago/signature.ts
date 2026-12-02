import { createHmac, timingSafeEqual } from 'node:crypto';

// Mercado Pago webhook signature check (pure, no I/O).
//
// Header:   x-signature: ts=<digits>,v1=<hex>
// Manifest: id:<data.id>;request-id:<x-request-id>;ts:<ts>;
//           (a pair is omitted when its value is missing)
// v1:       lowercase hex HMAC-SHA256(secret, manifest)
//
// No timestamp tolerance on purpose: Mercado Pago retries reuse the original
// notification (original ts), so rejecting "old" timestamps would drop valid
// retries. Replays are harmless because processing is idempotent and the
// payload is never trusted (the resource is re-fetched from the MP API).

export interface VerifyWebhookSignatureInput {
  signatureHeader: string | null | undefined;
  requestId: string | null | undefined;
  dataId: string | null | undefined;
  secret: string | null | undefined;
}

function parseSignatureHeader(header: string): { ts: string; v1: string } | null {
  let ts: string | undefined;
  let v1: string | undefined;

  for (const part of header.split(',')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim().toLowerCase();
    const value = part.slice(eq + 1).trim();
    if (key === 'ts') ts = value;
    else if (key === 'v1') v1 = value;
    // Unknown keys (e.g. v0) are ignored: only v1 is accepted.
  }

  if (!ts || !/^\d+$/.test(ts) || !v1) return null;
  return { ts, v1 };
}

function buildManifest(dataId: string | undefined, requestId: string | undefined, ts: string) {
  let manifest = '';
  if (dataId) manifest += `id:${dataId};`;
  if (requestId) manifest += `request-id:${requestId};`;
  manifest += `ts:${ts};`;
  return manifest;
}

function hmacMatches(secret: string, manifest: string, receivedHex: string): boolean {
  const expected = createHmac('sha256', secret).update(manifest).digest();
  if (!/^[0-9a-fA-F]+$/.test(receivedHex)) return false;
  const received = Buffer.from(receivedHex, 'hex');
  // timingSafeEqual throws on length mismatch, so compare lengths first.
  if (received.length !== expected.length) return false;
  return timingSafeEqual(received, expected);
}

export function verifyWebhookSignature({
  signatureHeader,
  requestId,
  dataId,
  secret,
}: VerifyWebhookSignatureInput): boolean {
  // Never skip validation when the secret is not configured.
  if (!secret) return false;
  if (!signatureHeader) return false;

  const parsed = parseSignatureHeader(signatureHeader);
  if (!parsed) return false;

  const id = dataId || undefined;
  const reqId = requestId || undefined;

  if (hmacMatches(secret, buildManifest(id, reqId, parsed.ts), parsed.v1)) return true;

  // Older MP docs said to lowercase alphanumeric ids; the official SDK does not.
  // Accepting both is safe: either way the HMAC needs the secret.
  const lowered = id?.toLowerCase();
  if (lowered && lowered !== id) {
    return hmacMatches(secret, buildManifest(lowered, reqId, parsed.ts), parsed.v1);
  }
  return false;
}
