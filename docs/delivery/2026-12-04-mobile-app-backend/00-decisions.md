# Mobile app backend (SP03): decisions

Source: the mobile repo's `docs/prp/portal-parity.md` §5 and `docs/prp/sub/sp03-backend-families.md`,
approved by Saurabh (3 Dec 2026, "backend changes" and starting wave 1). Scope: B1, B3 (request
path only), B5, B6. B2 and B3 self-service deletion are later (SP10, R4).

## Choices made while building (cheap to flip)

1. **B1:** only a request with *no* `Origin` header is newly let in. `Origin: null`, an empty
   value and any unlisted origin stay refused. The other functions don't change.
2. **B3 is a request, not a deletion.** One RPC records it; an admin deletes by hand
   (`supabase/README.md`, "Account deletion requests").
3. **How an admin learns of a request:** a list on Admin → Users, and an Activity entry (also on the
   admin dashboard's recent activity). No e-mail is sent. The Activity page alone was not enough:
   it shows the newest 100 entries, so a request could scroll off within the 30 days.
4. **Who may ask:** any signed-in, active account, including an unfinished one. A deactivated
   account is refused, like every other self-service function; they still have the e-mail route.
5. **No web "delete" button.** The web way to ask is the public page `/delete-account` (e-mail).
6. **No cancel function.** Someone who changes their mind tells us; the runbook removes the row.
7. **B5:** no rows are seeded, so every app version is accepted until a row is added by hand.
