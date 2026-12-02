import { verifyWebhookSignature } from './signature';

// Request-level logic of the Mercado Pago webhook, kept out of the route file
// so it can be tested with plain Request objects and injected deps.

export interface WebhookDeps {
  /** MP_WEBHOOK_SECRET; empty/undefined makes every request fail with 401. */
  secret: string | null | undefined;
  /** Upsert by (resourceId, type); returns the stored processedAt. */
  register(input: {
    resourceId: string;
    type: string;
    payload: { body: unknown; query: Record<string, string> };
  }): Promise<{ processedAt: Date | null }>;
  /** Persist the outcome. `processed: false` keeps the row reprocessable. */
  finish(input: {
    resourceId: string;
    type: string;
    result: string;
    processed: boolean;
  }): Promise<void>;
  process(type: string, resourceId: string): Promise<string>;
}

const MAX_ERROR_LENGTH = 200;

function json(status: number, body: Record<string, unknown>): Response {
  return Response.json(body, { status });
}

function str(value: unknown): string | null {
  if (typeof value === 'string' && value.trim() !== '') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return null;
}

function errorResult(error: unknown): string {
  // Only the message: never the request, headers or any token.
  const message = error instanceof Error ? error.message : 'unknown error';
  return `error: ${message}`.slice(0, MAX_ERROR_LENGTH);
}

export async function handleMercadoPagoWebhook(
  request: Request,
  deps: WebhookDeps,
): Promise<Response> {
  const url = new URL(request.url);
  const query = Object.fromEntries(url.searchParams.entries());

  let body: unknown = {};
  try {
    const text = await request.text();
    body = text ? JSON.parse(text) : {};
  } catch {
    body = {};
  }
  const bodyRecord =
    body && typeof body === 'object' ? (body as Record<string, unknown>) : ({} as Record<string, unknown>);
  const bodyData = bodyRecord.data as Record<string, unknown> | undefined;

  // data.id from the query string is what MP signs; body is only a fallback.
  const dataId = str(query['data.id']) ?? str(bodyData?.id);

  const valid = verifyWebhookSignature({
    signatureHeader: request.headers.get('x-signature'),
    requestId: request.headers.get('x-request-id'),
    dataId,
    secret: deps.secret,
  });
  if (!valid) return json(401, { error: 'invalid signature' });

  const type = str(bodyRecord.type) ?? str(query.topic) ?? str(query.type);
  if (!type || !dataId) return json(400, { error: 'missing type or data.id' });

  let stored: { processedAt: Date | null };
  try {
    stored = await deps.register({ resourceId: dataId, type, payload: { body, query } });
  } catch (error) {
    console.error('mercadopago webhook: could not store notification:', errorResult(error));
    // Not stored: let MP retry.
    return json(500, { error: 'storage failure' });
  }

  if (stored.processedAt) return json(200, { status: 'duplicate' });

  let result: string;
  let processed: boolean;
  try {
    result = await deps.process(type, dataId);
    processed = true;
  } catch (error) {
    result = errorResult(error);
    processed = false;
  }

  try {
    await deps.finish({ resourceId: dataId, type, result, processed });
  } catch (error) {
    console.error('mercadopago webhook: could not record result:', errorResult(error));
  }

  return json(200, { status: 'received' });
}
