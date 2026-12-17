import { render, screen, waitFor, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CLOCK, PAYMENTS_PAGE, PORTAL_ERRORS, PORTAL_ROUTES } from '@/constants';
import { assignPayment, deletePayment, recordPayment } from '@/services';
import type { Payment } from '@/services';
import { setupUser } from '@/test/user';

import AdminPaymentsPage from './admin-payments';

vi.mock('@/services', () => ({
  assignPayment: vi.fn(),
  deletePayment: vi.fn(),
  listPayments: vi.fn(),
  recordPayment: vi.fn(),
}));

const FAMILY = { code: 'AJ-1001', studentNames: ['Aarav Demo', 'Riya Demo'] };

const MATCHED: Payment = {
  id: 'p1',
  paidOn: '2026-12-10',
  amountCents: 66000,
  payerName: 'Pat Parent',
  reference: 'AJ-1001 Term 1',
  invoiceRef: 'INV-12',
  note: '',
  family: FAMILY,
};

const LOOSE: Payment = {
  id: 'p2',
  paidOn: '2026-12-11',
  amountCents: 5000,
  payerName: 'Someone Else',
  reference: 'for the kids',
  invoiceRef: '',
  note: '',
  family: null,
};

function renderPage(payments: Payment[]) {
  const Stub = createRoutesStub([
    {
      path: PORTAL_ROUTES.adminPayments,
      Component: AdminPaymentsPage,
      loader: () => ({ ok: true, data: payments }),
    },
  ]);
  render(<Stub initialEntries={[PORTAL_ROUTES.adminPayments]} />);
}

beforeEach(() => {
  vi.mocked(recordPayment).mockReset();
  vi.mocked(assignPayment).mockReset();
  vi.mocked(deletePayment).mockReset();
});

describe('Admin → Payments', () => {
  it('lists matched payments with the family, and unmatched ones apart', async () => {
    renderPage([MATCHED, LOOSE]);

    expect(await screen.findByText('AJ-1001')).toBeVisible();
    expect(screen.getByText(FAMILY.studentNames.join(CLOCK.listSeparator))).toBeVisible();
    expect(screen.getByText(PAYMENTS_PAGE.list.total(1, '$660.00'))).toBeVisible();
    // The unmatched one is not in the table: it is under Unmatched with its amount.
    expect(screen.getByText(/\$50\.00/)).toBeVisible();
    expect(screen.getByRole('button', { name: PAYMENTS_PAGE.unmatched.assign })).toBeDisabled();
  });

  it('finds payments by family code, name or description', async () => {
    const user = setupUser();
    renderPage([
      MATCHED,
      {
        ...MATCHED,
        id: 'p3',
        payerName: 'Other Person',
        family: { code: 'AJ-1002', studentNames: ['Zed'] },
      },
    ]);

    await user.type(await screen.findByLabelText(PAYMENTS_PAGE.list.searchLabel), 'aj-1002');

    expect(
      screen.queryByText(FAMILY.studentNames.join(CLOCK.listSeparator)),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Zed')).toBeVisible();
    expect(screen.getByText(PAYMENTS_PAGE.list.total(1, '$660.00'))).toBeVisible();
  });

  it('asks for what is missing and sends nothing', async () => {
    const user = setupUser();
    renderPage([]);

    await user.click(await screen.findByRole('button', { name: PAYMENTS_PAGE.record.submit }));

    expect(screen.getByText(PAYMENTS_PAGE.validation.amount)).toBeVisible();
    expect(screen.getByText(PAYMENTS_PAGE.validation.payer)).toBeVisible();
    expect(recordPayment).not.toHaveBeenCalled();
  });

  it('records a payment in cents and says which family it matched', async () => {
    vi.mocked(recordPayment).mockResolvedValue({ ok: true, data: { id: 'n1', code: 'AJ-1001' } });
    const user = setupUser();
    renderPage([]);

    await user.type(await screen.findByLabelText(PAYMENTS_PAGE.record.amountLabel), '330.50');
    await user.type(screen.getByLabelText(PAYMENTS_PAGE.record.payerLabel), ' Pat Parent ');
    await user.type(screen.getByLabelText(PAYMENTS_PAGE.record.referenceLabel), 'AJ-1001 term 1');
    await user.click(screen.getByRole('button', { name: PAYMENTS_PAGE.record.submit }));

    expect(await screen.findByText(PAYMENTS_PAGE.record.matched('AJ-1001'))).toBeVisible();
    expect(recordPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        amountCents: 33050,
        payerName: 'Pat Parent',
        reference: 'AJ-1001 term 1',
      }),
    );
  });

  it('says so when no family code was found in the description', async () => {
    vi.mocked(recordPayment).mockResolvedValue({ ok: true, data: { id: 'n1', code: null } });
    const user = setupUser();
    renderPage([]);

    await user.type(await screen.findByLabelText(PAYMENTS_PAGE.record.amountLabel), '50');
    await user.type(screen.getByLabelText(PAYMENTS_PAGE.record.payerLabel), 'Someone');
    await user.click(screen.getByRole('button', { name: PAYMENTS_PAGE.record.submit }));

    expect(await screen.findByText(PAYMENTS_PAGE.record.unmatched)).toBeVisible();
  });

  it('matches an unmatched payment by code, and shows a refused code', async () => {
    vi.mocked(assignPayment).mockResolvedValueOnce({ ok: false, error: 'familyNotFound' });
    vi.mocked(assignPayment).mockResolvedValueOnce({ ok: true, data: undefined });
    const user = setupUser();
    renderPage([LOOSE]);

    await user.type(await screen.findByLabelText(PAYMENTS_PAGE.unmatched.codeLabel), 'aj-9999');
    await user.click(screen.getByRole('button', { name: PAYMENTS_PAGE.unmatched.assign }));
    expect(await screen.findByText(PORTAL_ERRORS.familyNotFound)).toBeVisible();

    await user.click(screen.getByRole('button', { name: PAYMENTS_PAGE.unmatched.assign }));
    expect(await screen.findByText(PAYMENTS_PAGE.unmatched.assigned('AJ-9999'))).toBeVisible();
    expect(assignPayment).toHaveBeenLastCalledWith('p2', 'aj-9999');
  });

  it('deletes a payment only after a confirmation', async () => {
    vi.mocked(deletePayment).mockResolvedValue({ ok: true, data: undefined });
    const user = setupUser();
    renderPage([MATCHED]);

    const row = (await screen.findByText('Pat Parent')).closest('tr') as HTMLElement;
    await user.click(within(row).getByRole('button', { name: PAYMENTS_PAGE.list.delete }));
    expect(deletePayment).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog', {
      name: PAYMENTS_PAGE.list.confirmDeleteTitle,
    });
    await user.click(within(dialog).getByRole('button', { name: PAYMENTS_PAGE.list.delete }));

    await waitFor(() => expect(deletePayment).toHaveBeenCalledWith('p1'));
    expect(await screen.findByText(PAYMENTS_PAGE.list.deleted)).toBeVisible();
  });
});
