// @vitest-environment node
import { createHmac } from 'node:crypto';

import { describe, expect, it, vi } from 'vitest';

import { handleMercadoPagoWebhook, type WebhookDeps } from './webhook-handler';

const SECRET = 'webhook-secret';
const URL_BASE = 'https://app.test/api/webhooks/mercadopago';

function signed(dataId: string, requestId = 'req-1', ts = '1700000000', secret = SECRET) {
  const v1 = createHmac('sha256', secret)
    .update(`id:${dataId};request-id:${requestId};ts:${ts};`)
    .digest('hex');
  return { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': requestId };
}

function makeRequest(
  body: unknown,
  { dataId = '123', headers }: { dataId?: string | null; headers?: Record<string, string> } = {},
) {
  const url = dataId === null ? URL_BASE : `${URL_BASE}?data.id=${dataId}&type=payment`;
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function makeDeps(overrides: Partial<WebhookDeps> = {}) {
  const deps = {
    secret: SECRET,
    register: vi.fn(async () => ({ processedAt: null as Date | null })),
    finish: vi.fn(async () => {}),
    process: vi.fn(async () => 'ok'),
    ...overrides,
  };
  return deps as typeof deps & WebhookDeps;
}

describe('handleMercadoPagoWebhook', () => {
  it('rejects an invalid signature with 401 and stores/processes nothing', async () => {
    const deps = makeDeps();
    const res = await handleMercadoPagoWebhook(
      makeRequest({ type: 'payment', data: { id: '123' } }, { headers: signed('123', 'req-1', '1', 'wrong') }),
      deps,
    );

    expect(res.status).toBe(401);
    expect(deps.register).not.toHaveBeenCalled();
    expect(deps.process).not.toHaveBeenCalled();
  });

  it('rejects with 401 when the signature header is missing', async () => {
    const deps = makeDeps();
    const res = await handleMercadoPagoWebhook(makeRequest({ type: 'payment' }), deps);

    expect(res.status).toBe(401);
    expect(deps.register).not.toHaveBeenCalled();
  });

  it('rejects with 401 when the secret is not configured', async () => {
    const deps = makeDeps({ secret: '' });
    const res = await handleMercadoPagoWebhook(
      makeRequest({ type: 'payment', data: { id: '123' } }, { headers: signed('123', 'req-1', '1', '') }),
      deps,
    );

    expect(res.status).toBe(401);
    expect(deps.register).not.toHaveBeenCalled();
    expect(deps.process).not.toHaveBeenCalled();
  });

  it('stores a validly signed notification, processes it and returns 200', async () => {
    const deps = makeDeps();
    const body = { type: 'payment', data: { id: '123' } };
    const res = await handleMercadoPagoWebhook(makeRequest(body, { headers: signed('123') }), deps);

    expect(res.status).toBe(200);
    expect(deps.register).toHaveBeenCalledWith({
      resourceId: '123',
      type: 'payment',
      payload: { body, query: { 'data.id': '123', type: 'payment' } },
    });
    expect(deps.process).toHaveBeenCalledWith('payment', '123');
    expect(deps.finish).toHaveBeenCalledWith({
      resourceId: '123',
      type: 'payment',
      result: 'ok',
      processed: true,
    });
  });

  it('takes the type from the query (topic) and data.id from the body as fallbacks', async () => {
    const deps = makeDeps();
    const req = new Request(`${URL_BASE}?topic=payment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...signed('777') },
      body: JSON.stringify({ data: { id: 777 } }),
    });

    const res = await handleMercadoPagoWebhook(req, deps);

    expect(res.status).toBe(200);
    expect(deps.process).toHaveBeenCalledWith('payment', '777');
  });

  it('does not reprocess an already processed notification', async () => {
    const deps = makeDeps({
      register: vi.fn(async () => ({ processedAt: new Date() })),
    });
    const res = await handleMercadoPagoWebhook(
      makeRequest({ type: 'payment', data: { id: '123' } }, { headers: signed('123') }),
      deps,
    );

    expect(res.status).toBe(200);
    expect(deps.process).not.toHaveBeenCalled();
    expect(deps.finish).not.toHaveBeenCalled();
  });

  it('reprocesses a stored notification that was never processed', async () => {
    const deps = makeDeps({
      register: vi.fn(async () => ({ processedAt: null })),
    });
    const res = await handleMercadoPagoWebhook(
      makeRequest({ type: 'payment', data: { id: '123' } }, { headers: signed('123') }),
      deps,
    );

    expect(res.status).toBe(200);
    expect(deps.process).toHaveBeenCalledTimes(1);
  });

  it('answers 200 and records the error when processing fails', async () => {
    const deps = makeDeps({
      process: vi.fn(async () => {
        throw new Error('MP is down');
      }),
    });
    const res = await handleMercadoPagoWebhook(
      makeRequest({ type: 'payment', data: { id: '123' } }, { headers: signed('123') }),
      deps,
    );

    expect(res.status).toBe(200);
    expect(deps.finish).toHaveBeenCalledWith({
      resourceId: '123',
      type: 'payment',
      result: 'error: MP is down',
      processed: false,
    });
  });

  it('marks ignored results as processed', async () => {
    const deps = makeDeps({ process: vi.fn(async () => 'ignored') });
    await handleMercadoPagoWebhook(
      makeRequest({ type: 'payment', data: { id: '123' } }, { headers: signed('123') }),
      deps,
    );

    expect(deps.finish).toHaveBeenCalledWith(
      expect.objectContaining({ result: 'ignored', processed: true }),
    );
  });

  it('still answers 200 when persisting the result fails', async () => {
    const deps = makeDeps({
      finish: vi.fn(async () => {
        throw new Error('db down');
      }),
    });
    const res = await handleMercadoPagoWebhook(
      makeRequest({ type: 'payment', data: { id: '123' } }, { headers: signed('123') }),
      deps,
    );

    expect(res.status).toBe(200);
  });

  it('returns 500 (so MP retries) when the notification cannot be stored', async () => {
    const deps = makeDeps({
      register: vi.fn(async () => {
        throw new Error('db down');
      }),
    });
    const res = await handleMercadoPagoWebhook(
      makeRequest({ type: 'payment', data: { id: '123' } }, { headers: signed('123') }),
      deps,
    );

    expect(res.status).toBe(500);
    expect(deps.process).not.toHaveBeenCalled();
  });

  it('returns 400 for a signed request without a type', async () => {
    const deps = makeDeps();
    const req = new Request(`${URL_BASE}?data.id=123`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...signed('123') },
      body: JSON.stringify({}),
    });

    const res = await handleMercadoPagoWebhook(req, deps);

    expect(res.status).toBe(400);
    expect(deps.register).not.toHaveBeenCalled();
  });
});
