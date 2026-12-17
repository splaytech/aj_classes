import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getMyPaymentCodes, listPayments } from './payments.service';
import { getSupabase } from './supabase.client';

vi.mock('./supabase.client', () => ({ getSupabase: vi.fn() }));

beforeEach(() => vi.mocked(getSupabase).mockReset());

function fakeRpc(data: unknown, error: unknown = null) {
  const rpc = vi.fn().mockResolvedValue({ data, error });
  vi.mocked(getSupabase).mockResolvedValue({ rpc } as never);
  return rpc;
}

describe('getMyPaymentCodes', () => {
  it('asks the database and splits the answer into own code and children', async () => {
    const rpc = fakeRpc([
      { code: 'AA-07', holder: '', is_own: true },
      { code: 'AA-08', holder: 'Aarav Demo', is_own: false },
    ]);

    const result = await getMyPaymentCodes();

    expect(rpc).toHaveBeenCalledWith('my_payment_codes');
    expect(result).toEqual({
      ok: true,
      data: { own: 'AA-07', children: [{ name: 'Aarav Demo', code: 'AA-08' }] },
    });
  });

  it('has no own code when the database names none', async () => {
    fakeRpc([]);
    expect(await getMyPaymentCodes()).toEqual({ ok: true, data: { own: null, children: [] } });
  });

  it('turns a refusal into an error', async () => {
    fakeRpc(null, { code: '42501', message: 'not_admin' });
    const result = await getMyPaymentCodes();
    expect(result.ok).toBe(false);
  });
});

describe('listPayments', () => {
  it('names a code’s holders: students by name, accounts by name or e-mail', async () => {
    const query = {
      order: () => query,
      limit: () =>
        Promise.resolve({
          data: [
            {
              id: 'p1',
              paid_on: '2026-12-10',
              amount_cents: 500,
              payer_name: 'Pat',
              reference: 'AA-05',
              invoice_ref: '',
              note: '',
              family: {
                code: 'AA-05',
                students: [],
                accounts: [{ full_name: '', email: 'pat@example.com' }],
              },
            },
            {
              id: 'p2',
              paid_on: '2026-12-10',
              amount_cents: 500,
              payer_name: 'Sam',
              reference: 'nothing',
              invoice_ref: '',
              note: '',
              family: null,
            },
          ],
          error: null,
        }),
    };
    vi.mocked(getSupabase).mockResolvedValue({ from: () => ({ select: () => query }) } as never);

    const result = await listPayments();

    expect(result.ok && result.data.map((payment) => payment.paymentCode)).toEqual([
      { code: 'AA-05', holders: ['pat@example.com'] },
      null,
    ]);
  });
});
