// The announcement before mock tests go live, and what signed-in people are told about codes.
// The bar shows from `announceFrom` until `opensAt` (Melbourne time, AEDT in December). The
// public site's saved screenshots are taken at a frozen date before `announceFrom`, so the bar
// is not in them. When the first mock test is released, the live bar (mock-notice.constants.ts)
// takes over; change the two dates here for a later launch.

import { mockTestTypeRule } from './mock-test-types.constants';
import { PROGRAMME_SLUGS } from './programmes.constants';

export const MOCK_LAUNCH = {
  announceFrom: '2026-12-17T00:00:00+11:00',
  opensAt: '2026-12-18T15:00:00+11:00',
  regionLabel: 'Mock tests going live',
  // A non-breaking space keeps "3 pm" together on a phone.
  heading: 'Mock tests go live on Friday from 3\u00a0pm',
  detail: 'Register your interest and create your account now, so you are ready on the day.',
  close: 'Close',
  closeIcon: '×',
  registerInterest: 'Register interest',
  createAccount: 'Create account',
  // The first official mock test: what it is, what it costs, and what is not in it, so there are
  // no questions later. The full wording is in the Terms (content.constants.ts → TERMS).
  scope: {
    text: 'The first official mock test has three components: Mathematics, Quantitative Reasoning, and Reading and Verbal Reasoning. Writing is not taken online and is not part of this mock test or its score. $5 to attempt, free for AJ Classes students.',
    terms: '*T&Cs apply.',
  },
} as const;

/** The clock on the bar: what it counts to, and the unit names under the digits. */
export const MOCK_CLOCK = {
  opensIn: 'Opens in',
  closesIn: 'Closes in',
  days: 'days',
  hours: 'hrs',
  minutes: 'min',
  seconds: 'sec',
} as const;

const FEES = `${mockTestTypeRule(null).fee}, or ${mockTestTypeRule(PROGRAMME_SLUGS.naplan).fee} for a NAPLAN test,`;

/** Under Mock tests in a signed-up user's or a parent's account. Students are not shown it. */
export const MOCK_CODE_NOTE = {
  user: {
    text: `To take a mock test you need a code. Pay ${FEES} using PayID to get your code. Put your payment code, shown on your home page, in the payment description, and we will email you the mock test code.`,
    howToPay: 'How to pay',
  },
  parent: {
    text: `Please check your email from AJ Classes for your free mock test code. For more codes, contact AJ Classes or pay ${FEES} using PayID with your payment code.`,
    contact: 'Contact AJ Classes',
    howToPay: 'How to pay',
  },
} as const;
