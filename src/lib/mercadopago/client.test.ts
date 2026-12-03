import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createMercadoPagoClient, MercadoPagoError } from './client';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

type Call = [string, RequestInit];

describe('mercadopago client', () => {
  beforeEach(() => {
    process.env.MP_ACCESS_TOKEN = 'TEST-token';
  });
  afterEach(() => {
    delete process.env.MP_ACCESS_TOKEN;
  });

  it('creates a preapproval with the exact body and auth header', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ id: 'pre_1', init_point: 'https://mp/init', status: 'pending' }),
    );
    const client = createMercadoPagoClient({ fetchImpl, appUrl: 'https://app.test' });

    const result = await client.createPreapproval({
      externalReference: 'user_1',
      payerEmail: 'a@b.com',
    });

    expect(result.id).toBe('pre_1');
    const [url, init] = fetchImpl.mock.calls[0] as unknown as Call;
    expect(url).toBe('https://api.mercadopago.com/preapproval');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer TEST-token');
    expect(JSON.parse(init.body as string)).toEqual({
      reason: 'KmNeto Pro',
      external_reference: 'user_1',
      payer_email: 'a@b.com',
      status: 'pending',
      back_url: 'https://app.test/pro/confirmando',
      auto_recurring: {
        frequency: 1,
        frequency_type: 'months',
        transaction_amount: 149,
        currency_id: 'MXN',
      },
    });
  });

  it('adds free_trial only when trialDays > 0', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ id: 'p', init_point: 'x', status: 'pending' }),
    );
    const client = createMercadoPagoClient({ fetchImpl, appUrl: 'https://app.test' });

    await client.createPreapproval({ externalReference: 'u', payerEmail: 'e', trialDays: 7 });
    await client.createPreapproval({ externalReference: 'u', payerEmail: 'e', trialDays: 0 });

    const bodies = fetchImpl.mock.calls.map((c) =>
      JSON.parse((c as unknown as Call)[1].body as string),
    );
    expect(bodies[0].auto_recurring.free_trial).toEqual({ frequency: 7, frequency_type: 'days' });
    expect(bodies[1].auto_recurring).not.toHaveProperty('free_trial');
  });

  it('gets and cancels a preapproval', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: 'pre_1', status: 'canceled' }));
    const client = createMercadoPagoClient({ fetchImpl, appUrl: 'https://app.test' });

    await client.getPreapproval('pre_1');
    await client.cancelPreapproval('pre_1');

    const [getUrl, getInit] = fetchImpl.mock.calls[0] as unknown as Call;
    const [putUrl, putInit] = fetchImpl.mock.calls[1] as unknown as Call;
    expect(getUrl).toBe('https://api.mercadopago.com/preapproval/pre_1');
    expect(getInit.method).toBe('GET');
    expect(putUrl).toBe('https://api.mercadopago.com/preapproval/pre_1');
    expect(putInit.method).toBe('PUT');
    expect(JSON.parse(putInit.body as string)).toEqual({ status: 'cancelled' });
  });

  it('fetches authorized payments and payments', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: 1 }));
    const client = createMercadoPagoClient({ fetchImpl, appUrl: 'https://app.test' });

    await client.getAuthorizedPayment('42');
    await client.getPayment('99');

    expect((fetchImpl.mock.calls[0] as unknown as Call)[0]).toBe(
      'https://api.mercadopago.com/authorized_payments/42',
    );
    expect((fetchImpl.mock.calls[1] as unknown as Call)[0]).toBe(
      'https://api.mercadopago.com/v1/payments/99',
    );
  });

  it('throws MercadoPagoError with status and body on non-2xx, without leaking the token', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ message: 'bad' }, 400));
    const client = createMercadoPagoClient({ fetchImpl, appUrl: 'https://app.test' });

    const error = await client.getPreapproval('x').catch((e) => e);
    expect(error).toBeInstanceOf(MercadoPagoError);
    expect(error.status).toBe(400);
    expect(error.body).toEqual({ message: 'bad' });
    expect(error.message).not.toContain('TEST-token');
  });

  it('throws when the token is missing', async () => {
    delete process.env.MP_ACCESS_TOKEN;
    const fetchImpl = vi.fn();
    const client = createMercadoPagoClient({ fetchImpl, appUrl: 'https://app.test' });
    await expect(client.getPreapproval('x')).rejects.toBeInstanceOf(MercadoPagoError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('searches authorized payments by preapproval_id and returns results', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ paging: { total: 1 }, results: [{ id: 7, preapproval_id: 'pre 1' }] }),
    );
    const client = createMercadoPagoClient({ fetchImpl, appUrl: 'https://app.test' });

    const results = await client.searchAuthorizedPayments('pre 1');

    expect(results).toEqual([{ id: 7, preapproval_id: 'pre 1' }]);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as Call;
    expect(url).toBe('https://api.mercadopago.com/authorized_payments/search?preapproval_id=pre%201');
    expect(init.method).toBe('GET');
  });

  it('returns an empty list when the search response has no results', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ paging: { total: 0 } }));
    const client = createMercadoPagoClient({ fetchImpl, appUrl: 'https://app.test' });
    expect(await client.searchAuthorizedPayments('pre_1')).toEqual([]);
  });

  it('passes an abort signal for the timeout', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: 'x' }));
    const client = createMercadoPagoClient({ fetchImpl, appUrl: 'https://app.test' });
    await client.getPreapproval('x');
    const init = (fetchImpl.mock.calls[0] as unknown as Call)[1];
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
});
