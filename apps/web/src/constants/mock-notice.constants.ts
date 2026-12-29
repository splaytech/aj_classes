// The bar across the top of every public page while a mock test is open or about to open.
// It shows only when the database says so (public-mock-notice.client.ts); otherwise nothing.
// It never names the tests or a price: several can be live at once, and their fees differ.

export const MOCK_NOTICE = {
  regionLabel: 'Mock test notice',
  liveHeading: 'Mock tests are live',
  liveDetail: 'Sign in to view the mock test.',
  opensHeading: (when: string) => `Mock tests open ${when}`,
  opensDetail: 'Sign in or register to get ready.',
  signIn: 'Sign in',
  register: 'Register',
  fee: {
    free: 'Free for AJ Classes students.',
    terms: '*T&Cs apply.',
    payIntro:
      'Not an AJ Classes student? Pay by PayID with your payment code, shown on your home page after you sign in, and we will email you the code for the test.',
    howToPay: 'How to pay',
  },
} as const;
