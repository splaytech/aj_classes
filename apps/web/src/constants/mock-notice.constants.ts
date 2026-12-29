// The bar across the top of every public page while a mock test is open or about to open.
// It shows only when the database says so (public-mock-notice.client.ts); otherwise nothing.
// It never names the tests or a price: several can be live at once, and their fees differ. People
// see which are live, and how to pay, after they sign in.

export const MOCK_NOTICE = {
  regionLabel: 'Mock test notice',
  liveHeading: 'Mock tests are live',
  liveDetail: 'Sign in to view which ones are live and attempt them.',
  opensHeading: (when: string) => `Mock tests open ${when}`,
  opensDetail: 'Sign in or register to get ready.',
  signIn: 'Sign in',
  register: 'Register',
} as const;
