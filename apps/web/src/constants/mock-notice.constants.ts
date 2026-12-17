// The bar across the top of every public page while a mock test is open or about to open.
// It shows only when the database says so (public-mock-notice.client.ts); otherwise nothing.

export const MOCK_NOTICE = {
  regionLabel: 'Mock test notice',
  openHeading: 'Mock test open now',
  opensHeading: 'Mock test opens',
  closes: 'Closes',
  signIn: 'Sign in',
  register: 'Register',
} as const;
