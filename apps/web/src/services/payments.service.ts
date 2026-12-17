// Payment codes and payments (docs/delivery/2026-12-17-family-payments). Every person has their own
// code (AA-01 to ZZ-99). Reads go to the database (RLS: admins read every payment and code; a person
// reads their own code and a parent their children's); writes go through admin functions that find
// the person from the one code in the bank description.

import { toErrorKey } from './auth-errors';
import { attempt, fail, succeed } from './result';
import { getSupabase } from './supabase.client';
import type {
  MyPaymentCodes,
  Payment,
  PaymentCode,
  PaymentInput,
  RecordedPayment,
  Result,
} from './types';

type CodeRow = {
  code: string;
  students: { full_name: string }[];
  accounts: { full_name: string; email: string }[];
};

type PaymentRow = {
  id: string;
  paid_on: string;
  amount_cents: number;
  payer_name: string;
  reference: string;
  invoice_ref: string;
  note: string;
  family: CodeRow | null;
};

const MOST_RECENT = 1000;

function toPaymentCode(row: CodeRow): PaymentCode {
  const holders = [
    ...row.students.map((student) => student.full_name),
    ...row.accounts.map((account) => account.full_name || account.email),
  ];
  return { code: row.code, holders: holders.sort((a, b) => a.localeCompare(b)) };
}

export async function listPayments(): Promise<Result<Payment[]>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('family_payments')
      .select(
        'id, paid_on, amount_cents, payer_name, reference, invoice_ref, note, family:families(code, students(full_name), accounts:profiles(full_name, email))',
      )
      .order('paid_on', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(MOST_RECENT);
    if (error) return fail(toErrorKey(error));

    return succeed(
      (data as unknown as PaymentRow[]).map((row) => ({
        id: row.id,
        paidOn: row.paid_on,
        amountCents: row.amount_cents,
        payerName: row.payer_name,
        reference: row.reference,
        invoiceRef: row.invoice_ref,
        note: row.note,
        paymentCode: row.family && toPaymentCode(row.family),
      })),
    );
  });
}

export async function recordPayment(input: PaymentInput): Promise<Result<RecordedPayment>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_record_payment', {
      paid: input.paidOn,
      amount_cents: input.amountCents,
      payer: input.payerName,
      reference: input.reference,
      invoice_ref: input.invoiceRef,
      note: input.note,
    });
    if (error) return fail(toErrorKey(error));
    const result = data as { id: string; code: string | null };
    return succeed({ id: result.id, code: result.code });
  });
}

/** Matches a payment to the person with this code. */
export async function assignPayment(paymentId: string, code: string): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('admin_assign_payment', {
      payment: paymentId,
      family_code: code,
    });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

export async function deletePayment(paymentId: string): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('admin_delete_payment', { payment: paymentId });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

/** The signed-in person's own code, and a parent's children's codes (the database decides). */
export async function getMyPaymentCodes(): Promise<Result<MyPaymentCodes>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('my_payment_codes');
    if (error) return fail(toErrorKey(error));
    const rows = data as { code: string; holder: string; is_own: boolean }[];
    return succeed({
      own: rows.find((row) => row.is_own)?.code ?? null,
      children: rows
        .filter((row) => !row.is_own)
        .map((row) => ({ name: row.holder, code: row.code })),
    });
  });
}
