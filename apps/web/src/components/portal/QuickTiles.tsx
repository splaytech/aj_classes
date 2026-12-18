// The tiles every home page has: paying (with the payment codes) and contacting us.

import Typography from '@mui/material/Typography';
import { CreditCard, Mail } from 'lucide-react';

import { BUSINESS, DASHBOARD, ROUTES } from '@/constants';
import { usePaymentCodes } from '@/lib/use-payment-codes';

import { QuickTile } from './Dashboard';

/** A parent sees their own code and each child's, so the right one goes on each payment. */
export function PayTile() {
  const codes = usePaymentCodes();
  if (!codes || (codes.own === null && codes.children.length === 0)) return null;
  const lines = [
    ...(codes.own === null ? [] : [DASHBOARD.ownCode(codes.own)]),
    ...codes.children.map((child) => DASHBOARD.codeLine(child.name, child.code)),
  ];

  return (
    <QuickTile icon={CreditCard} label={DASHBOARD.pay} href={ROUTES.pay} wide>
      {lines.map((line) => (
        <Typography key={line} variant="body2" color="textSecondary">
          {line}
        </Typography>
      ))}
    </QuickTile>
  );
}

export function ContactTile() {
  return <QuickTile icon={Mail} label={DASHBOARD.contact} href={`mailto:${BUSINESS.email}`} wide />;
}
