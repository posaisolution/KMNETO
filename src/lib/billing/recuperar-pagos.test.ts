import { describe, expect, it, vi } from 'vitest';

import type { ProcesarUser, UserUpdate } from './procesar-notificacion';
import { recuperarPagos } from './recuperar-pagos';

const NOW = new Date('2026-12-01T12:00:00Z');

function setup(payments: Record<string, { status: string; date_approved?: string }>) {
  let user: ProcesarUser = {
    id: 'u1',
    paidUntil: new Date('2026-11-01T00:00:00Z'),
    cancelRequestedAt: null,
    lastPaymentAt: null,
  };
  const authorized = Object.keys(payments).map((id) => ({
    id: Number(id),
    preapproval_id: 'pre_1',
    payment: { id: `pay_${id}` },
  }));
  const mp = {
    searchAuthorizedPayments: vi.fn(async () => authorized),
    getAuthorizedPayment: vi.fn(async (id: string) => ({
      id,
      preapproval_id: 'pre_1',
      payment: { id: `pay_${id}` },
    })),
    getPayment: vi.fn(async (id: string) => payments[id.replace('pay_', '')]),
    getPreapproval: vi.fn(),
  };
  const deps = {
    mp,
    findUserByPreapprovalId: vi.fn(async () => user),
    findUserById: vi.fn(async () => user),
    updateUser: vi.fn(async (_id: string, data: UserUpdate) => {
      user = { ...user, ...data };
    }),
  };
  return { deps, getUser: () => user };
}

describe('recuperarPagos', () => {
  it('extends paidUntil from the payment date for an approved payment, not from now', async () => {
    const { deps, getUser } = setup({
      '1': { status: 'approved', date_approved: '2026-11-20T10:00:00Z' },
    });

    const count = await recuperarPagos({ preapprovalId: 'pre_1', now: NOW, deps });

    expect(count).toBe(1);
    expect(getUser().paidUntil).toEqual(new Date('2026-12-20T10:00:00Z'));
  });

  it('does not extend paidUntil for a rejected payment', async () => {
    const { deps, getUser } = setup({
      '1': { status: 'rejected', date_approved: '2026-11-20T10:00:00Z' },
    });
    const before = getUser().paidUntil;

    await recuperarPagos({ preapprovalId: 'pre_1', now: NOW, deps });

    expect(getUser().paidUntil).toEqual(before);
  });

  it('returns 0 and touches nothing when there are no authorized payments', async () => {
    const { deps } = setup({});
    expect(await recuperarPagos({ preapprovalId: 'pre_1', now: NOW, deps })).toBe(0);
    expect(deps.updateUser).not.toHaveBeenCalled();
  });
});
