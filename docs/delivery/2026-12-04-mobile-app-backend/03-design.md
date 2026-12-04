# Design

## Contracts

### B1 `POST /functions/v1/invite-redeem`
Unchanged body and replies. The app sends no `Origin`. 403 now means "an `Origin` that isn't listed".
The decision is a pure function, `invite-redeem/origin.ts`, so it is tested without the stack.

### B3 `public.request_account_deletion() returns timestamptz` (final)
- Call: `supabase.rpc('request_account_deletion')`, no arguments, signed in.
- Returns the time of the (first) request.
- Errors: signed out → `42501` (no execute grant). Signed in but no active profile → `42501`,
  message `not_allowed`.
- Safe to call twice. It does not sign anyone out or delete anything.
- There is no "have I asked?" read: calling it asks.

Admin: `public.admin_list_deletion_requests()` returns
`(profile_id uuid, full_name text, email text, role app_role, requested_at timestamptz)`; admin
with two-step only (`not_admin` otherwise).

Data: `private.account_deletion_requests(profile_id pk → profiles on delete cascade,
requested_at)`, no grants, row-level security on with no policies. New audit action
`account_deletion_requested` (actor and target are the caller).

### B5 `public.app_minimum_build(platform text) returns integer`
As in the mobile repo's `contracts.md`. Data: `private.app_minimum_builds(platform pk
'ios'|'android', minimum_build >= 0)`, no grants, no rows.

**For Security review: `app_minimum_build` is granted to `anon`.** It is `security definer`, reads
one integer from a table that holds nothing personal, and takes a text that is only compared.

## Files
- `supabase/migrations/20261207100000_account_deletion_requests.sql`, `…20261207100100_app_minimum_build.sql`
- `supabase/functions/invite-redeem/{origin.ts,index.ts}`
- `supabase/tests/database/{account_deletion,app_minimum_build}.test.sql`, the function pin in
  `open_sign_up_access.test.sql`, `scripts/test-invite-redeem.mjs`
- Web: Admin → Users section, `/delete-account`, privacy wording, constants, `database.types.ts`
  (hand-edited; confirm with `pnpm db:types`)

## Gap review (requirements, security, design)
1. **B1 weakens little.** The origin check only ever restrained browsers, and browsers send
   `Origin` on cross-origin POSTs. A script could already set any `Origin`. The token (single use,
   14 days) and the SQL rate limit are the real controls. The limit's key is the leftmost
   `x-forwarded-for`, which a caller can spoof (accepted in ADR-0010); this change does not alter
   it. **Security still has to agree before it ships.**
2. **A child can press "delete".** A student's own account can file a request. The policy today
   says parents ask for a child's account. The admin must decide; the app wording and any "we ask
   your parent" rule are Saurabh's call. Not invented here.
3. **A stolen session can file a request.** It deletes nothing; an admin acts by hand and the
   runbook says to confirm with the account holder first. A password-only staff session can file
   one too, for the same reason accepted.
4. **Last admin.** A request doesn't touch the account, so the guard is only needed at R4.
5. **What survives deletion.** The request row cascades away and its Activity entry loses its
   names. Other `audit_log` entries stay, and `details` keeps invited e-mail addresses and
   children's names; nothing scrubs them (not built, on purpose). Both public pages say so.
   Consent choices live on rows that deletion removes, so the runbook exports them first.
6. **Web deployed before the migrations:** the Users page keeps working and says the requests
   couldn't be loaded.
7. **Migrations first at release:** the app tolerates a missing B5 function (contract), not a
   missing B3 one.
8. **Privacy wording runs ahead of the app** if the web ships before the app is published. Deploy
   it with, or just before, the first store release.
9. **Fonts:** the wording assumes the app ships its fonts instead of downloading them from Google
   (parity US-0.2). Being done in the app now (lead, 4 Dec 2026).
10. **In-app deletion entry** is built by SP10. Neither public page mentions it yet; add then:
    "In the app you can also ask from Account → Delete my account."

## Not in scope
Self-service deletion, e-mail to admins, B2 app links.
