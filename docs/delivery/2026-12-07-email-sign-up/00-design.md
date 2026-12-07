# E-mail sign-up on, along with Google

Requirement (Saurabh, 7 Dec 2026): "now we want to enable email sign up as well along with google".

## What already exists
E-mail sign-up is built and tested (ADR-0011) and was switched off for the first release
(`private.sign_up_settings.email_open = false`, migration 20261117100000). The sign-up page already
shows the name and e-mail form when the switch is on, and always shows Continue with Google.

## Change
1. Migration `20261207110000_email_sign_up_on.sql`: set `email_open = true` on the settings row. It
   runs when Saurabh runs `deploy.sh`, so he decides when.
2. `deploy.sh` no longer stops (and closes sign-up) when e-mail sign-up is on; that gate existed only
   for the Google-only release. Its test cases are removed. The other post-push checks of the hosted
   Auth settings (hook on, captcha on, confirmations on, e-mail cap, Google on) stay.
3. No web change: the page reads the switch.

## Risks (from the 2026 open sign-up security review, still true)
| # | Risk | Guard |
|---|---|---|
| R1 | A raw sign-up reply can show whether an address has an account | Accepted by Saurabh, 14 Nov 2026 |
| R2/R4 | Sign-ups to made-up addresses cause bounces; Resend Free is 100 e-mails a day and a high bounce rate can pause sending, which also stops invites and password resets | Turnstile, 15 new e-mail sign-ups per rolling 24 hours, confirmation e-mail before an account is live; watch Resend → Suppressions and Bounces; Resend Pro (about A$31 a month) if e-mail ever runs out; the kill switch on Admin → Users closes sign-up |

## Release
Database first (`supabase/scripts/deploy.sh`), then nothing else: no website change. Check afterwards
that the live sign-up page shows the e-mail form, and watch Resend for bounces for the first days.
