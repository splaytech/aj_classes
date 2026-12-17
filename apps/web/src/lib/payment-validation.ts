// Checks a payment an admin typed, before it is sent. The database checks it again.

import { PAYMENT_LIMITS, PAYMENTS_PAGE } from '@/constants';

import { parseDollars } from './money';

export type PaymentDraft = {
  paidOn: string; // yyyy-mm-dd
  amount: string; // as typed
  payerName: string;
  reference: string;
  invoiceRef: string;
  note: string;
};

export type PaymentErrors = Partial<Record<'paidOn' | 'amount' | 'payerName', string>>;

export function emptyPaymentDraft(today: string): PaymentDraft {
  return { paidOn: today, amount: '', payerName: '', reference: '', invoiceRef: '', note: '' };
}

/** Empty when the payment can be recorded. `today` is yyyy-mm-dd in the admin's own day. */
export function validatePayment(draft: PaymentDraft, today: string): PaymentErrors {
  const texts = PAYMENTS_PAGE.validation;
  const errors: PaymentErrors = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.paidOn)) errors.paidOn = texts.date;
  else if (draft.paidOn > today) errors.paidOn = texts.dateFuture;

  const cents = parseDollars(draft.amount);
  if (cents === null || cents <= 0) errors.amount = texts.amount;
  else if (cents > PAYMENT_LIMITS.amountMax * 100) errors.amount = texts.amountMax;

  if (draft.payerName.trim() === '') errors.payerName = texts.payer;
  return errors;
}
