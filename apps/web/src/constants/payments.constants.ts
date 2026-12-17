// Paying fees: the public page (/pay), the family code families see in the portal, and Admin →
// Payments. The family code is how a bank line is matched to a family (docs/delivery/
// 2026-12-17-family-payments). Error messages live in error.constants.ts.

import { BUSINESS } from './business.constants';

/** The name a bank shows when someone types our PayID (checked by Saurabh, 17 Dec 2026). */
export const PAYID_NAME = BUSINESS.name;

export const PAY_PAGE = {
  seo: {
    title: 'How to pay | AJ Classes',
    description: 'Pay AJ Classes fees by PayID or bank transfer, using your family code.',
  },
  navLabel: 'How to pay',
  eyebrow: 'Fees',
  heading: 'How to pay',
  intro:
    'Pay by PayID from your banking app. Put your family code in the payment description so we can match your payment to the right students.',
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
      title: 'Find your family code',
      text: 'It looks like AJ-1001. You can see it on your home page after you sign in to the portal, and on your invoice. One code covers all your children.',
    },
    {
      title: 'Pay to our PayID',
      text: 'In your banking app choose Pay anyone, then PayID, and enter our ABN. The amount is on your invoice. Fees are plus GST.',
    },
    {
      title: 'Put your code in the description',
      text: 'Type your family code in the payment description, for example “AJ-1001 Term 1”. Without it we may not know who paid.',
    },
  ],
  after: {
    heading: 'After you pay',
    text: 'We match payments to invoices by hand, so it can take a few days to show as paid.',
  },
  help: {
    text: 'Can’t find your code, or something looks wrong?',
    link: 'Email us',
  },
  feesLink: 'See our fees',
  errorBoundary: {
    heading: 'Something went wrong',
    text: 'We couldn’t show this page. Please try again, or go back to the home page.',
    backHome: 'Back to the home page',
  },
} as const;

/** The family code as a parent sees it (portal home). */
export const FAMILY_CODE_CARD = {
  heading: 'Paying fees',
  intro:
    'Put your family code in the description when you pay, so we can match your payment. One code covers all your children.',
  codeLabel: 'Your family code',
  codeLabelFor: (names: string) => `Family code for ${names}`,
  payId: (abn: string) => `Pay to PayID (ABN) ${abn}. Your bank will show ${PAYID_NAME}.`,
  more: 'How to pay',
} as const;

export const FAMILY_ADMIN = {
  heading: 'Family code',
  intro:
    'The code families put in their payment description. Brothers and sisters share one code: enter their sibling’s code to join that family.',
  currentLine: (code: string) => `Family code: ${code}`,
  codeLabel: 'Join the family with this code',
  codeHint: 'For example AJ-1001',
  join: 'Move to this family',
  joining: 'Moving…',
  startNew: 'Give a new family code',
  confirmNewTitle: 'Give a new family code?',
  confirmNewText: (name: string) =>
    `${name} will leave their current family and get a code of their own. Payments already recorded stay with the old code.`,
  done: (code: string) => `Family code is now ${code}.`,
  sharedWith: (names: string) => `Shared with ${names}.`,
  columnHeading: 'Family',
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
    'Record each payment from the bank statement. The family code in the description matches it to a family; a payment without a valid code goes to Unmatched. Parents never see this page.',
  record: {
    heading: 'Record a payment',
    dateLabel: 'Date paid',
    amountLabel: 'Amount ($)',
    amountHint: 'Dollars, as on the bank line.',
    payerLabel: 'Paid by',
    payerHint: 'The name on the bank line.',
    referenceLabel: 'Description on the bank line',
    referenceHint: 'Paste it as it is. We look for the family code in it.',
    invoiceLabel: 'Invoice number (optional)',
    noteLabel: 'Note (optional)',
    submit: 'Record payment',
    submitting: 'Recording…',
    matched: (code: string) => `Recorded, matched to ${code}.`,
    unmatched: 'Recorded, but no family code was found in the description. It is under Unmatched.',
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
    empty: 'Nothing unmatched. Every payment has a family.',
    codeLabel: 'Family code',
    assign: 'Match',
    assigning: 'Matching…',
    assigned: (code: string) => `Matched to ${code}.`,
  },
  list: {
    heading: 'Matched payments',
    searchLabel: 'Search by family code, name or description',
    empty: 'No payments yet.',
    noMatches: 'No payments match.',
    total: (count: number, amount: string) =>
      `${count} ${count === 1 ? 'payment' : 'payments'}, ${amount} in total`,
    columns: {
      date: 'Date',
      amount: 'Amount',
      paidBy: 'Paid by',
      family: 'Family',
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
