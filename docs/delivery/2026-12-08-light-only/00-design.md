# Light mode only; no Notifications settings

Requirement (Saurabh, 8 Dec 2026): remove the Notifications section from Account ("remove this
option as well"), and "disable and hide dark mode option and setting from account. only keep light
as default".

## Change
- **Account page**: the Appearance section (System / Light / Dark) and the Notifications section
  (three e-mail switches) are gone. The page keeps Change password and, for staff, Two-step.
- **Dark mode removed everywhere in the portal**: the header toggle, the saved choice, the dark CSS
  block, the dark MUI palette, the device-setting watcher, the Turnstile dark theme. The portal always
  renders light. The public site was already light only.
- **E-mails**: the footer said "go to Account → Notifications". It now says "To stop these emails,
  email us at hello@ajclasses.com.au", with a mailto link. Edge function `notifications` (template and
  copy) changed, so `deploy.sh` redeploys it.
- Dead web code removed: ThemeToggle, theme-mode, appearance-context, the settings get/save service
  functions and their tests.

## Left as is
- Database table `notification_settings` and the worker's check of it: no rows means every e-mail is
  on, so everyone gets all three. Existing rows (switches someone already turned off) are still
  honoured. Nothing in the portal changes them any more.

## Gaps
| # | Gap | Handling |
|---|---|---|
| 1 | Someone who turned an e-mail off before still has it off, with no way to turn it back on | Ask us by e-mail; could clear the rows with one SQL statement if wanted |
| 2 | People can no longer switch these service e-mails off themselves | They e-mail us; say so in the footer. Service messages, not marketing |
| 3 | The edge function change needs `deploy.sh` to take effect | Release note |
| 4 | test-notifications.mjs end-to-end part not run (needs the local function from this branch) | Footer checked by rendering the three e-mails directly |
