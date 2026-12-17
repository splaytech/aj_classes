import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BUSINESS, MOCK_CODE_NOTE, ROUTES } from '@/constants';

import { MockCodeNote } from './MockCodeNote';

describe('MockCodeNote', () => {
  it('tells a signed-up user to pay using PayID to get a code', () => {
    render(<MockCodeNote area="user" />);

    expect(screen.getByText(MOCK_CODE_NOTE.user.text, { exact: false })).toBeVisible();
    expect(screen.getByRole('link', { name: MOCK_CODE_NOTE.user.howToPay })).toHaveAttribute(
      'href',
      ROUTES.pay,
    );
    expect(screen.queryByRole('link', { name: MOCK_CODE_NOTE.parent.contact })).toBeNull();
  });

  it('tells a parent to check their e-mail for a free code, and to contact us or pay for more', () => {
    render(<MockCodeNote area="parent" />);

    expect(screen.getByText(MOCK_CODE_NOTE.parent.text, { exact: false })).toBeVisible();
    expect(screen.getByRole('link', { name: MOCK_CODE_NOTE.parent.contact })).toHaveAttribute(
      'href',
      `mailto:${BUSINESS.email}`,
    );
    expect(screen.getByRole('link', { name: MOCK_CODE_NOTE.parent.howToPay })).toHaveAttribute(
      'href',
      ROUTES.pay,
    );
  });

  it('shows a student nothing', () => {
    const { container } = render(<MockCodeNote area="student" />);
    expect(container).toBeEmptyDOMElement();
  });
});
