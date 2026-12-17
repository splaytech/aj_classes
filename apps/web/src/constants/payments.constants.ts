// Paying AJ Classes: the public page (/pay), the payment code every person sees in the portal, and
// Admin → Payments. A payment code (AA-01 to ZZ-99) is how a bank line is matched to the person it
// is for (docs/delivery/2026-12-17-family-payments). Error messages live in error.constants.ts.

import { BUSINESS } from './business.constants';

/** The name a bank shows when someone types our PayID (checked by Saurabh, 17 Dec 2026). */
export const PAYID_NAME = BUSINESS.name;

export const PAY_PAGE = {
  seo: {
    title: 'How to pay | AJ Classes',
    description: 'Pay AJ Classes fees by PayID or bank transfer, using your payment code.',
  },
  eyebrow: 'Fees',
  heading: 'How to pay',
  intro:
    'Pay by PayID from your banking app. Put your payment code in the payment description so we can match your payment to the right person.',
  details: {
    heading: 'Our PayID',
    typeLabel: 'PayID type',
    type: 'ABN',
    numberLabel: 'PayID',
    nameLabel: 'Your bank will show',
    nameNote: 'If the name is different, stop and contact us before you pay.',
  },
  stepsHeading: 'Three steps',
  steps: [
    {
      title: 'Find your payment code',
      text: 'It looks like AA-01. Everyone has their own, so a student, a parent and a signed-up user each have a different one. Sign in to the portal and you will see yours on your home page and on your Account page.',
    },
    {
      title: 'Pay to our PayID',
      text: 'In your banking app choose Pay anyone, then PayID, and enter our ABN. The amount is on your invoice. Fees are plus GST.',
    },
    {
      title: 'Put the code in the description',
      text: 'Type the payment code of the person you are paying for in the payment description, for example “AA-01 Term 1”. Without it we may not know who paid.',
    },
  ],
  after: {
    heading: 'After you pay',
    text: 'We match payments to invoices by hand, so it can take a few days to show as paid.',
  },
  help: {
    text: 'Can’t find your payment code, or something looks wrong?',
    link: 'Email us',
  },
  feesLink: 'See our fees',
  errorBoundary: {
    heading: 'Something went wrong',
    text: 'We couldn’t show this page. Please try again, or go back to the home page.',
    backHome: 'Back to the home page',
  },
} as const;

/** A person's own payment code, and a parent's children's codes (home pages and Account). */
export const PAYMENT_CODE_CARD = {
  heading: 'Your payment code',
  intro:
    'Put this code in the description when you pay, so we know who the payment is from. Everyone has their own code.',
  own: 'Your code',
  childrenIntro: 'For a child’s class fees, use their own code:',
  childCode: (name: string) => `${name}’s code`,
  payId: (abn: string) => `Pay to PayID (ABN) ${abn}. Your bank will show ${PAYID_NAME}.`,
  more: 'How to pay',
} as const;

/** The student's code on their admin page. A person's code never changes. */
export const ADMIN_PAYMENT_CODE = {
  heading: 'Payment code',
  intro: 'The code this student puts in the description when they pay. Each person has their own.',
  currentLine: (code: string) => `Payment code: ${code}`,
} as const;

export const PAYMENT_LIMITS = {
  payerMax: 100,
  referenceMax: 200,
  invoiceMax: 50,
  noteMax: 500,
  amountMax: 1_000_000,
} as const;

export const PAYMENTS_PAGE = {
  heading: 'Payments',
  intro:
    'Record each payment from the bank statement. The payment code in the description matches it to a person; a payment without one valid code goes to Unmatched. Parents never see this page.',
  record: {
    heading: 'Record a payment',
    dateLabel: 'Date paid',
    amountLabel: 'Amount ($)',
    amountHint: 'Dollars, as on the bank line.',
    payerLabel: 'Paid by',
    payerHint: 'The name on the bank line.',
    referenceLabel: 'Description on the bank line',
    referenceHint: 'Paste it as it is. We look for the payment code in it.',
    invoiceLabel: 'Invoice number (optional)',
    noteLabel: 'Note (optional)',
    submit: 'Record payment',
    submitting: 'Recording…',
    matched: (code: string) => `Recorded, matched to ${code}.`,
    unmatched:
      'Recorded, but not exactly one payment code was found in the description. It is under Unmatched.',
  },
  validation: {
    date: 'Enter the date it was paid.',
    dateFuture: 'That date is in the future.',
    amount: 'Enter an amount above $0.',
    amountMax: 'That amount is too large. Check it.',
    payer: 'Enter who paid.',
  },
  unmatched: {
    heading: 'Unmatched',
    empty: 'Nothing unmatched. Every payment has a person.',
    codeLabel: 'Payment code',
    assign: 'Match',
    assigning: 'Matching…',
    assigned: (code: string) => `Matched to ${code}.`,
  },
  list: {
    heading: 'Matched payments',
    searchLabel: 'Search by payment code, name or description',
    empty: 'No payments yet.',
    noMatches: 'No payments match.',
    total: (count: number, amount: string) =>
      `${count} ${count === 1 ? 'payment' : 'payments'}, ${amount} in total`,
    columns: {
      date: 'Date',
      amount: 'Amount',
      paidBy: 'Paid by',
      family: 'Code and holder',
      description: 'Description',
      invoice: 'Invoice',
      actions: 'Actions',
    },
    students: (names: string) => names,
    delete: 'Delete',
    confirmDeleteTitle: 'Delete this payment?',
    confirmDeleteText: (amount: string, payer: string) =>
      `This removes the ${amount} payment from ${payer}. Use it only to fix a mistake.`,
    deleted: 'Payment deleted.',
  },
} as const;
