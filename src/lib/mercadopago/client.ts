import { env } from '@/lib/env';

import {
  MP_API_BASE,
  MP_STATUS_CANCELED,
  MP_STATUS_PENDING,
  PRO_BACK_PATH,
  PRO_PLAN,
} from './constants';

export class MercadoPagoError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = 'MercadoPagoError';
    this.status = status;
    this.body = body;
  }
}

/** Only the fields we rely on; MP returns more. Statuses are opaque strings. */
export interface MpPreapproval {
  id: string;
  status: string;
  init_point?: string;
  next_payment_date?: string;
  external_reference?: string;
  payer_id?: number | string;
}

export type MpResource = Record<string, unknown> & { id?: string | number };

export interface CreatePreapprovalInput {
  externalReference: string;
  payerEmail: string;
  trialDays?: number;
}

export interface MercadoPagoClient {
  createPreapproval(input: CreatePreapprovalInput): Promise<MpPreapproval>;
  getPreapproval(id: string): Promise<MpPreapproval>;
  cancelPreapproval(id: string): Promise<MpPreapproval>;
  getAuthorizedPayment(id: string): Promise<MpResource>;
  getPayment(id: string): Promise<MpResource>;
  /** Authorized payments (invoices) of one subscription. */
  searchAuthorizedPayments(preapprovalId: string): Promise<MpResource[]>;
}

interface ClientOptions {
  fetchImpl?: typeof fetch;
  appUrl?: string;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Free-trial block for auto_recurring.
 * TODO: verify in sandbox. The MP docs for this field are unclear, so it is
 * isolated here and only emitted when trialDays > 0.
 */
function freeTrial(trialDays: number | undefined) {
  if (!trialDays || trialDays <= 0) return {};
  return { free_trial: { frequency: trialDays, frequency_type: 'days' } };
}

export function createMercadoPagoClient(options: ClientOptions = {}): MercadoPagoClient {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    // Read at call time so rotating the token needs no re-import. Never logged.
    const token = process.env.MP_ACCESS_TOKEN;
    if (!token) {
      throw new MercadoPagoError('Mercado Pago access token is not configured', 0, null);
    }

    const fetchImpl = options.fetchImpl ?? fetch;
    const response = await fetchImpl(`${MP_API_BASE}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });

    const text = await response.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }

    if (!response.ok) {
      throw new MercadoPagoError(
        `Mercado Pago request failed: ${method} ${path} -> ${response.status}`,
        response.status,
        parsed,
      );
    }
    return parsed as T;
  }

  return {
    createPreapproval({ externalReference, payerEmail, trialDays }) {
      const appUrl = options.appUrl ?? env.APP_URL;
      return request<MpPreapproval>('POST', '/preapproval', {
        reason: PRO_PLAN.name,
        external_reference: externalReference,
        payer_email: payerEmail,
        status: MP_STATUS_PENDING,
        back_url: `${appUrl}${PRO_BACK_PATH}`,
        auto_recurring: {
          frequency: PRO_PLAN.frequency,
          frequency_type: PRO_PLAN.frequencyType,
          transaction_amount: PRO_PLAN.amount,
          currency_id: PRO_PLAN.currency,
          ...freeTrial(trialDays),
        },
      });
    },
    getPreapproval: (id) => request<MpPreapproval>('GET', `/preapproval/${encodeURIComponent(id)}`),
    cancelPreapproval: (id) =>
      request<MpPreapproval>('PUT', `/preapproval/${encodeURIComponent(id)}`, {
        status: MP_STATUS_CANCELED,
      }),
    getAuthorizedPayment: (id) =>
      request<MpResource>('GET', `/authorized_payments/${encodeURIComponent(id)}`),
    getPayment: (id) => request<MpResource>('GET', `/v1/payments/${encodeURIComponent(id)}`),
    // Official docs (reference "Search authorized payments"):
    // https://www.mercadopago.com.mx/developers/es/reference/subscriptions/_authorized_payments_search/get
    // GET /authorized_payments/search?preapproval_id=... -> { paging, results: [...] }
    async searchAuthorizedPayments(preapprovalId) {
      const body = await request<{ results?: unknown }>(
        'GET',
        `/authorized_payments/search?preapproval_id=${encodeURIComponent(preapprovalId)}`,
      );
      return Array.isArray(body?.results) ? (body.results as MpResource[]) : [];
    },
  };
}

export const mercadoPagoClient = createMercadoPagoClient();
