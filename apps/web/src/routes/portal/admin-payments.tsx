// Admin → Payments: record each payment from the bank statement against a family code, match
// the ones that arrived without a valid code, and see what each family has paid. Parents and
// tutors never see this page (the database refuses them).

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useLoaderData, useRevalidator } from 'react-router';

import { ConfirmDialog, LoadError, PageHeader, TextInput } from '@/components/portal';
import { CLOCK, PAYMENT_LIMITS, PAYMENTS_PAGE, PORTAL_SEO } from '@/constants';
import { formatDate } from '@/lib/format';
import { formatCents, parseDollars } from '@/lib/money';
import { emptyPaymentDraft, validatePayment } from '@/lib/payment-validation';
import type { PaymentErrors } from '@/lib/payment-validation';
import { buildPortalMeta } from '@/lib/seo';
import { toIsoDate } from '@/lib/timetable';
import { usePortalAction } from '@/lib/use-portal-action';
import { assignPayment, deletePayment, listPayments, recordPayment } from '@/services';
import type { Payment } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.adminPayments);
}

// Access (admin) is checked by the admin layout.
export async function clientLoader() {
  return listPayments();
}

function matches(payment: Payment, needle: string): boolean {
  if (!needle) return true;
  const text = [
    payment.paymentCode?.code,
    ...(payment.paymentCode?.holders ?? []),
    payment.payerName,
    payment.reference,
    payment.invoiceRef,
  ]
    .join(' ')
    .toLowerCase();
  return text.includes(needle);
}

export default function AdminPaymentsPage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const revalidator = useRevalidator();
  const action = usePortalAction();
  const today = toIsoDate(new Date());
  const [draft, setDraft] = useState(emptyPaymentDraft(today));
  const [errors, setErrors] = useState<PaymentErrors>({});
  const [search, setSearch] = useState('');
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [toDelete, setToDelete] = useState<Payment | null>(null);

  if (!loaded.ok) return <LoadError error={loaded.error} />;

  const texts = PAYMENTS_PAGE;
  const unmatched = loaded.data.filter((payment) => payment.paymentCode === null);
  const needle = search.trim().toLowerCase();
  const matched = loaded.data.filter((payment) => payment.paymentCode && matches(payment, needle));
  const matchedTotal = matched.reduce((sum, payment) => sum + payment.amountCents, 0);

  function set(field: keyof typeof draft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  async function record() {
    const found = validatePayment(draft, today);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    let code: string | null = null;
    const worked = await action.run(async () => {
      const result = await recordPayment({
        paidOn: draft.paidOn,
        amountCents: parseDollars(draft.amount) ?? 0,
        payerName: draft.payerName.trim(),
        reference: draft.reference.trim(),
        invoiceRef: draft.invoiceRef.trim(),
        note: draft.note.trim(),
      });
      if (result.ok) code = result.data.code;
      return result;
    });
    if (!worked) return;
    action.announce(code ? texts.record.matched(code) : texts.record.unmatched);
    setDraft(emptyPaymentDraft(today));
    revalidator.revalidate();
  }

  async function assign(payment: Payment) {
    const code = codes[payment.id] ?? '';
    const worked = await action.run(() => assignPayment(payment.id, code));
    if (!worked) return;
    action.announce(texts.unmatched.assigned(code.trim().toUpperCase()));
    revalidator.revalidate();
  }

  async function confirmDelete() {
    if (!toDelete) return;
    const worked = await action.run(() => deletePayment(toDelete.id), texts.list.deleted);
    setToDelete(null);
    if (worked) revalidator.revalidate();
  }

  return (
    <>
      <PageHeader title={texts.heading} intro={texts.intro} />
      <Stack spacing={2} sx={{ mb: 2 }}>
        {action.notice && <Alert severity="success">{action.notice}</Alert>}
        {action.error && <Alert severity="error">{action.error}</Alert>}
      </Stack>

      <Paper variant="outlined" sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
          {texts.record.heading}
        </Typography>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextInput
              id="payment-date"
              type="date"
              label={texts.record.dateLabel}
              value={draft.paidOn}
              onChange={(value) => set('paidOn', value)}
              error={errors.paidOn}
            />
            <TextInput
              id="payment-amount"
              inputMode="decimal"
              label={texts.record.amountLabel}
              value={draft.amount}
              onChange={(value) => set('amount', value)}
              hint={texts.record.amountHint}
              error={errors.amount}
            />
          </Stack>
          <TextInput
            id="payment-payer"
            label={texts.record.payerLabel}
            value={draft.payerName}
            onChange={(value) => set('payerName', value)}
            maxLength={PAYMENT_LIMITS.payerMax}
            hint={texts.record.payerHint}
            error={errors.payerName}
          />
          <TextInput
            id="payment-reference"
            label={texts.record.referenceLabel}
            value={draft.reference}
            onChange={(value) => set('reference', value)}
            maxLength={PAYMENT_LIMITS.referenceMax}
            hint={texts.record.referenceHint}
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextInput
              id="payment-invoice"
              label={texts.record.invoiceLabel}
              value={draft.invoiceRef}
              onChange={(value) => set('invoiceRef', value)}
              maxLength={PAYMENT_LIMITS.invoiceMax}
            />
            <TextInput
              id="payment-note"
              label={texts.record.noteLabel}
              value={draft.note}
              onChange={(value) => set('note', value)}
              maxLength={PAYMENT_LIMITS.noteMax}
            />
          </Stack>
          <Box>
            <Button variant="contained" onClick={record} disabled={action.busy}>
              {action.busy ? texts.record.submitting : texts.record.submit}
            </Button>
          </Box>
        </Stack>
      </Paper>

      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
        {texts.unmatched.heading}
      </Typography>
      {unmatched.length === 0 ? (
        <Typography color="textSecondary" sx={{ mb: 4 }}>
          {texts.unmatched.empty}
        </Typography>
      ) : (
        <Stack spacing={2} sx={{ mb: 4 }}>
          {unmatched.map((payment) => (
            <Paper key={payment.id} variant="outlined" sx={{ p: 2 }}>
              <Stack
                direction={{ xs: 'column', md: 'row' }}
                spacing={2}
                sx={{ justifyContent: 'space-between', alignItems: { md: 'center' } }}
              >
                <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                  <Typography sx={{ fontWeight: 700 }}>
                    {formatCents(payment.amountCents)}
                    {CLOCK.listSeparator}
                    {payment.payerName}
                    {CLOCK.listSeparator}
                    {formatDate(payment.paidOn)}
                  </Typography>
                  {payment.reference && (
                    <Typography color="textSecondary">{payment.reference}</Typography>
                  )}
                </Box>
                <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                  <TextField
                    size="small"
                    label={texts.unmatched.codeLabel}
                    value={codes[payment.id] ?? ''}
                    onChange={(event) =>
                      setCodes((current) => ({ ...current, [payment.id]: event.target.value }))
                    }
                  />
                  <Button
                    variant="contained"
                    disabled={action.busy || !(codes[payment.id] ?? '').trim()}
                    onClick={() => assign(payment)}
                  >
                    {action.busy ? texts.unmatched.assigning : texts.unmatched.assign}
                  </Button>
                  <Button color="error" disabled={action.busy} onClick={() => setToDelete(payment)}>
                    {texts.list.delete}
                  </Button>
                </Stack>
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}

      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
        {texts.list.heading}
      </Typography>
      <TextField
        size="small"
        label={texts.list.searchLabel}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        sx={{ mb: 2, maxWidth: 420, width: '100%' }}
      />
      {matched.length > 0 && (
        <Typography sx={{ mb: 1, fontWeight: 700 }}>
          {texts.list.total(matched.length, formatCents(matchedTotal))}
        </Typography>
      )}
      {matched.length === 0 ? (
        <Typography color="textSecondary">
          {loaded.data.length === unmatched.length ? texts.list.empty : texts.list.noMatches}
        </Typography>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{texts.list.columns.date}</TableCell>
                <TableCell align="right">{texts.list.columns.amount}</TableCell>
                <TableCell>{texts.list.columns.paidBy}</TableCell>
                <TableCell>{texts.list.columns.family}</TableCell>
                <TableCell>{texts.list.columns.description}</TableCell>
                <TableCell>{texts.list.columns.invoice}</TableCell>
                <TableCell>{texts.list.columns.actions}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {matched.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>{formatDate(payment.paidOn)}</TableCell>
                  <TableCell align="right">{formatCents(payment.amountCents)}</TableCell>
                  <TableCell>{payment.payerName}</TableCell>
                  <TableCell>
                    <Typography sx={{ fontWeight: 700 }}>{payment.paymentCode?.code}</Typography>
                    <Typography variant="body2" color="textSecondary">
                      {payment.paymentCode?.holders.join(CLOCK.listSeparator)}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ overflowWrap: 'anywhere' }}>{payment.reference}</TableCell>
                  <TableCell>{payment.invoiceRef}</TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      color="error"
                      disabled={action.busy}
                      onClick={() => setToDelete(payment)}
                    >
                      {texts.list.delete}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={texts.list.confirmDeleteTitle}
        text={texts.list.confirmDeleteText(
          formatCents(toDelete?.amountCents ?? 0),
          toDelete?.payerName ?? '',
        )}
        confirmLabel={texts.list.delete}
        destructive
        busy={action.busy}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
