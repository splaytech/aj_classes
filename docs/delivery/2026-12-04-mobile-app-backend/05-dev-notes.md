# Developer notes

## New wording for Saurabh to approve (AC-15)

Privacy Policy, new section **The AJ Classes app** (after "Portal accounts"):

> The AJ Classes app for iPhone and Android uses the same portal account and database as the portal on our website, so what this policy says about portal accounts applies to the app too, including for students under 18. To keep you signed in, the app keeps your sign-in session on your phone. If you turn on unlocking with your face, fingerprint or passcode, your phone does the check: the app is told only whether it passed, and never receives your face, fingerprint or passcode. When you sign in, the app shows the same Cloudflare Turnstile check as our website, which, like any web request, sends your IP address and details about your device to Cloudflare. The app has no advertising and no analytics, and it doesn’t ask for your location or contacts.

Privacy Policy, "Where your information is stored", changed words in bold:

> The check that you’re a person on our sign-in, sign-up and password pages **and when you sign in to the app**: Cloudflare Turnstile, on its global network.

Privacy Policy, "Closing an account and deleting information": a new link under it, **How to ask us
to delete your account**, and "We keep only what the law requires, such as invoices…" is replaced by:

> We keep invoices for 5 years, as tax law requires, and the record of any media consent. Our log of changes to portal accounts is kept too, and its entries can still include an invited person’s email address and a child’s name. Other records are kept as described in How long we keep it.

Page `/delete-account` (all new; `ACCOUNT_DELETION` in `content.constants.ts`):

> **Delete your AJ Classes account**
> This page is about the account you use to sign in to the AJ Classes portal and the AJ Classes app.
>
> **How to ask**
> Email us at the address below from the email address on your account, and ask us to delete the account. Parents can ask for their own account or their child’s student account, and adults can ask for their own.
>
> **What we delete, and when**
> We do it within 30 days: we delete the portal account and, for a student, their work, marks, feedback and mock tests, and the matching records in our customer records system. Mock test answers and scores are deleted with any account. A parent’s account stays open unless they ask us to close it too.
>
> **What we keep**
> We keep invoices for 5 years, as tax law requires, and the record of any media consent, for 7 years after the item stops being used. Our log of changes to portal accounts is kept too, and its entries can still include an invited person’s email address and a child’s name. Copies in our providers’ backups are removed as those backups expire.

## Where the app statements come from
Mobile repo `develop` at `81f5968`: `pubspec.yaml` (no advertising or analytics package),
`AndroidManifest.xml` and `Info.plist` (no location or contacts permission), `biometric_gate.dart`
(`local_auth`; device passcode allowed), `turnstile_captcha_provider.dart`,
`supabase_client_provider.dart` (the session is kept on the phone). Re-check at the release build.

## Checked
- After rebasing onto local `develop` (289ceea): frozen install and `pnpm run check` pass
  (`VITE_APP_ENV=staging`).
- `/delete-account` and `/privacy` from the built files in headless Chrome: 375 and 1280 light,
  375 dark, no sideways scroll; every other host blocked.

## Not run (another session owns the local stack)
- Both migrations, `pnpm db:test` (including `account_deletion.test.sql`,
  `app_minimum_build.test.sql` and the changed function pin).
- `pnpm test:functions` (`test-invite-redeem.mjs` now expects a no-Origin call to be handled) and
  the `index.ts` change itself in the edge runtime.
- `pnpm db:types`: `database.types.ts` was edited by hand.
- The consent export query in `supabase/README.md`: written from the migrations, never run.
- Admin → Users in a real browser (unit tests only), the Playwright e2e specs and Lighthouse.
