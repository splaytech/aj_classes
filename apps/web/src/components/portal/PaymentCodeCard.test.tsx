import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BUSINESS, PAYMENT_CODE_CARD, ROUTES } from '@/constants';
import { usePaymentCodes } from '@/lib/use-payment-codes';

import { PaymentCodeCard } from './PaymentCodeCard';

vi.mock('@/lib/use-payment-codes', () => ({ usePaymentCodes: vi.fn() }));

beforeEach(() => vi.mocked(usePaymentCodes).mockReset());

describe('PaymentCodeCard', () => {
  it('shows a person their own code, the PayID and a link to how to pay', () => {
    vi.mocked(usePaymentCodes).mockReturnValue({ own: 'AA-07', children: [] });
    render(<PaymentCodeCard />);

    expect(screen.getByText('AA-07')).toBeVisible();
    expect(screen.getByText(PAYMENT_CODE_CARD.own)).toBeVisible();
    expect(screen.getByText(PAYMENT_CODE_CARD.payId(BUSINESS.abn))).toBeVisible();
    expect(screen.getByRole('link', { name: PAYMENT_CODE_CARD.more })).toHaveAttribute(
      'href',
      ROUTES.pay,
    );
  });

  it('shows a parent their own code and each child’s code by name', () => {
    vi.mocked(usePaymentCodes).mockReturnValue({
      own: 'AA-07',
      children: [
        { name: 'Aarav Demo', code: 'AA-08' },
        { name: 'Riya Demo', code: 'AA-09' },
      ],
    });
    render(<PaymentCodeCard />);

    expect(screen.getByText('AA-07')).toBeVisible();
    expect(screen.getByText(PAYMENT_CODE_CARD.childCode('Aarav Demo'))).toBeVisible();
    expect(screen.getByText('AA-08')).toBeVisible();
    expect(screen.getByText(PAYMENT_CODE_CARD.childCode('Riya Demo'))).toBeVisible();
    expect(screen.getByText('AA-09')).toBeVisible();
  });

  it('shows a student only their own code, with no children list', () => {
    vi.mocked(usePaymentCodes).mockReturnValue({ own: 'AA-10', children: [] });
    render(<PaymentCodeCard />);

    expect(screen.queryByText(PAYMENT_CODE_CARD.childrenIntro)).not.toBeInTheDocument();
  });

  it('shows nothing while loading or when there is no code', () => {
    vi.mocked(usePaymentCodes).mockReturnValue(null);
    const { container, rerender } = render(<PaymentCodeCard />);
    expect(container).toBeEmptyDOMElement();

    vi.mocked(usePaymentCodes).mockReturnValue({ own: null, children: [] });
    rerender(<PaymentCodeCard />);
    expect(container).toBeEmptyDOMElement();
  });
});
