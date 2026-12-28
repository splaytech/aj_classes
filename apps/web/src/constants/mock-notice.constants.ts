// The bar across the top of every public page while a mock test is open or about to open.
// It shows only when the database says so (public-mock-notice.client.ts); otherwise nothing.

export const MOCK_NOTICE = {
  regionLabel: 'Mock test notice',
  openHeading: (tests: number) => `${tests === 1 ? 'Mock test' : 'Mock tests'} open now`,
  opensHeading: (tests: number) => (tests === 1 ? 'Mock test opens' : 'Mock tests open'),
  closes: 'Closes',
  separator: ' · ',
  signIn: 'Sign in',
  register: 'Register',
  fee: {
    price: (fee: string) => `${fee} per mock test, free for AJ Classes students.`,
    terms: '*T&Cs apply.',
    payIntro:
      'Not an AJ Classes student? Pay by PayID with your payment code, shown on your home page after you sign in, and we will email you the code for the test.',
    howToPay: 'How to pay',
  },
} as const;
