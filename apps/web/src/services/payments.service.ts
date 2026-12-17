// Family codes and payments (docs/delivery/2026-12-17-family-payments). Reads go to the database
// (RLS: admins read every payment, a parent reads only their own family's code); writes go
// through admin functions that find the family from the code in the bank description.

import { toErrorKey } from './auth-errors';
import { getFamilyClient } from './family-client';
import { attempt, fail, succeed } from './result';
import { getSupabase } from './supabase.client';
import type { FamilyCode, Payment, PaymentInput, RecordedPayment, Result } from './types';

type FamilyRow = { code: string; students: { full_name: string }[] };

type PaymentRow = {
  id: string;
  paid_on: string;
  amount_cents: number;
  payer_name: string;
  reference: string;
  invoice_ref: string;
  note: string;
  family: FamilyRow | null;
};

const MOST_RECENT = 1000;

function toFamilyCode(row: FamilyRow): FamilyCode {
  return {
    code: row.code,
    studentNames: row.students
      .map((student) => student.full_name)
      .sort((a, b) => a.localeCompare(b)),
  };
}

export async function listPayments(): Promise<Result<Payment[]>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('family_payments')
      .select(
        'id, paid_on, amount_cents, payer_name, reference, invoice_ref, note, family:families(code, students(full_name))',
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
        family: row.family && toFamilyCode(row.family),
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

/** Matches a payment to the family with this code. */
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

/** Moves a student into the family with this code; a blank code gives them a new family. */
export async function setStudentFamily(studentId: string, code: string): Promise<Result<string>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('admin_set_student_family', {
      student: studentId,
      family_code: code,
    });
    return error ? fail(toErrorKey(error)) : succeed(data as string);
  });
}

/** The parent's own families: the code to put in the payment description. */
export async function listMyFamilyCodes(): Promise<Result<FamilyCode[]>> {
  return attempt(async () => {
    const supabase = await getFamilyClient('parent');
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase
      .from('families')
      .select('code, students(full_name)')
      .order('code');
    if (error) return fail(toErrorKey(error));
    return succeed((data as unknown as FamilyRow[]).map(toFamilyCode));
  });
}
