import { describe, expect, it } from 'vitest';

import { PAYMENTS_PAGE } from '@/constants';

import { emptyPaymentDraft, validatePayment } from './payment-validation';

const TODAY = '2026-12-17';
const GOOD = { ...emptyPaymentDraft(TODAY), amount: '330', payerName: 'Pat Parent' };

describe('validatePayment', () => {
  it('accepts a dated, paid amount with a payer', () => {
    expect(validatePayment(GOOD, TODAY)).toEqual({});
  });

  it('asks for each missing part', () => {
    const errors = validatePayment({ ...GOOD, paidOn: '', amount: '', payerName: '  ' }, TODAY);
    expect(errors).toEqual({
      paidOn: PAYMENTS_PAGE.validation.date,
      amount: PAYMENTS_PAGE.validation.amount,
      payerName: PAYMENTS_PAGE.validation.payer,
    });
  });

  it('refuses a future date, a zero amount and an enormous one', () => {
    expect(validatePayment({ ...GOOD, paidOn: '2026-12-18' }, TODAY).paidOn).toBe(
      PAYMENTS_PAGE.validation.dateFuture,
    );
    expect(validatePayment({ ...GOOD, amount: '0' }, TODAY).amount).toBe(
      PAYMENTS_PAGE.validation.amount,
    );
    expect(validatePayment({ ...GOOD, amount: '99999999' }, TODAY).amount).toBe(
      PAYMENTS_PAGE.validation.amountMax,
    );
  });
});
