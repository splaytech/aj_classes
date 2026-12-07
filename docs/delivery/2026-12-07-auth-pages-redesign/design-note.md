# Sign in and Create account: split-screen redesign

Visual and layout change only, from Saurabh's two reference screenshots. No auth logic, service or database change.

## What changed
- `AuthCard` is now the split page for every auth screen (sign in, create account, forgot password, code, invite, join, callback): white form side, and from 900px up a navy brand card on a pale-yellow stage (`AuthBrandPanel`, decorative, `aria-hidden`). Under 900px the card is hidden and the form fills the screen.
- Sign in and Create account get an eyebrow, a serif headline, a two-link tab switcher (`AuthTabs`, a nav of links with `aria-current`), Google first, an "Or with email" divider, placeholders, and a full-width navy submit with an arrow (`Button variant="auth"`).
- Password: the eye icon sits inside the box (shared by every `PasswordInput`; the button keeps its "Show password / Hide password" label), and "Forgot password?" sits on the label row.
- All words are in `constants/portal.constants.ts` (`AUTH_TABS`, `AUTH_BRAND`, `LOGIN_PAGE`) and `sign-up.constants.ts`. Colours are new tokens in `theme.css` (`--color-auth-*`), with contrast pairs added to `theme-contrast.test.ts`.

## Decisions to know about
1. The reference's Create account page has a password box and a Terms checkbox. They are not on the page: sign-up here takes name and e-mail only, the password is chosen on the finish step, and the Terms box (with its consent record) is on that step. Adding them would change the auth flow, so the page keeps the existing privacy notice line.
2. Headlines changed to the reference wording: "Ready to learn?" and "Start learning with us." (the h1; still one per page). The tab names are "Sign in" and "Create account". The old "New to AJ Classes? Create an account" line and "Already have an account?" line are replaced by the tabs; the sent and closed cards keep their own "Sign in" link.
3. Serif font: the reference font is not on the site and nothing was downloaded. `--font-display` is a system serif stack (Iowan Old Style, Palatino, Georgia). To match the reference exactly, a web font (about 30-60 KB WOFF2 per weight) would need Saurabh's OK for file name and source.
4. Tabs show on Sign in only while sign-up is open (as the old link did); Google shows only when Google is on; Create account still shows only what is switched on.

## Tests
Updated: `login.test.tsx` (tab instead of prompt line), `open-sign-up.spec.ts` (link "Create account", h1 "Start learning with us."), contrast pairs.
