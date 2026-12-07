# Requirement and acceptance criteria

## B1: invite redeem from the app
- AC-1 A `POST` to `invite-redeem` with no `Origin` header is handled like one from the site.
- AC-2 Any `Origin` value that isn't listed (including `null` and empty) gets 403 `forbidden`.
- AC-3 Token checks, single use, the 10 per 15 minutes per address limit and the replies don't change.

## B3: ask for my account to be deleted
- AC-4 A signed-in, active person can ask, for their own account only (no parameter).
- AC-5 Asking again returns the first request's time and adds nothing.
- AC-6 Signed-out callers and deactivated accounts are refused.
- AC-7 An admin with two-step sees every open request, oldest first, on Admin → Users, and an
  Activity entry is written once. Nobody else can list them.
- AC-8 Deleting the account removes the request.
- AC-9 `/delete-account` is public, needs no sign-in and says how to ask, what is deleted, what is
  kept and how long it takes. It is in the sitemap and linked from the Privacy Policy wording.

## B5: minimum app version
- AC-10 `app_minimum_build('ios' | 'android')` returns the stored number, signed in or out.
- AC-11 Any other value, `null`, or no row returns 0.
- AC-12 Nobody can read or write the table through the API.

## B6: privacy policy covers the app
- AC-13 The wording covers the app, children's use, Cloudflare in the app and how to ask for deletion.
- AC-14 Each new statement is traceable to code or to wording already in the policy.
- AC-15 Saurabh reads the wording before it is deployed.
