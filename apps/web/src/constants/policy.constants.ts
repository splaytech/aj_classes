// Words for the updated policies: the public page that lists them, and the page everyone accepts
// them on at their next sign-in (Saurabh, 7 Dec 2026).

import { BUSINESS } from './business.constants';
import { ROUTES } from './routes.constants';

/** Said on the public policies page only, which the consent boxes link to. */
export const CONSENT_OPT_OUT = `You can opt out of sharing results, videos, news and offers, or class recordings, each separately, at any time by e-mailing ${BUSINESS.email}.`;

export const POLICIES_PAGE = {
  heading: 'Our policies',
  intro:
    'The policies that apply when you join AJ Classes. Read them here before you agree in the box.',
  items: [
    {
      label: 'Terms & Conditions',
      href: ROUTES.terms,
      text: 'Fees and refunds, health and emergencies, supervision, drop-off and pick-up, and how our classes run.',
    },
    {
      label: 'Privacy Policy',
      href: ROUTES.privacy,
      text: 'What we collect, how we use it, who we share it with, and your choices.',
    },
  ],
  choicesHeading: 'Your choices',
  choices: CONSENT_OPT_OUT,
} as const;

export const POLICY_UPDATE_PAGE = {
  heading: 'We’ve updated our policies',
  intro:
    'Please read and accept them to carry on. You’ll then go straight to the page you were heading to.',
  // The box for accounts with no consents (students, tutors, admins).
  terms: {
    before: 'I agree to the updated ',
    termsLink: 'Terms & Conditions',
    between: ' and the ',
    privacyLink: 'Privacy Policy',
    after: '.',
    policiesLink: 'Read all our policies',
  },
  submit: 'Accept and continue',
  submitting: 'Saving…',
  signOut: 'Not you? Sign out',
} as const;
