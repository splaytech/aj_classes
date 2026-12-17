// The bar across the top of every public page while a mock test is open or about to open.
// It shows only when the database says so (public-mock-notice.client.ts); otherwise nothing.

export const MOCK_NOTICE = {
  regionLabel: 'Mock test notice',
  openHeading: 'Mock test open now',
  opensHeading: 'Mock test opens',
  closes: 'Closes',
  signIn: 'Sign in',
  register: 'Register',
  fee: {
    price: '$5 per mock test, free for AJ Classes students.',
    terms: '*T&Cs apply.',
    payIntro:
      'Not an AJ Classes student? Pay by PayID with your family code, shown on your profile after you sign in, and we will email you the code for the test.',
    howToPay: 'How to pay',
  },
  // The How to pay page arrives with family payments (ROUTES.pay there); until it is merged the
  // link has nowhere to go, so merge that first.
  howToPayPath: '/pay',
} as const;
