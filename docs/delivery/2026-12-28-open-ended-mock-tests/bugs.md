# Observations (no failing case found)

No defect was found that breaks an acceptance rule. Three small things:

## OBS-1 (Low): 'infinity' written to results_at of a released non-open-ended test is not rejected
Steps: as admin (aal2), `PATCH /rest/v1/mock_exams?id=eq.<released selective, unpublished>` body `{"results_at":"infinity"}`.
Expected: refused, like closes_at='infinity' (400 mock_closing_earlier).
Actual: 200; the trigger turns it into null and then the default results date (next weekday 11:59 pm after closing), so the results date is silently changed. Admin-only, results not yet published, data stays valid.

## OBS-2 (Info): admin codes panel mentions closing on a test with no closing date
Admin page of a released needs-code NAPLAN test says "Codes stop working when the test closes." beside "No closing date". Admin pages may mention it (design rule 3), so not a defect; wording could be dropped if you want it neutral.

## OBS-3 (Info, by design): upcoming tests share the banner only with the same opening time
Two NAPLAN tests released to open at different minutes show one name until both are open; same minute shows both. Set both to the same time (e.g. 9:00 am) to get both names on the countdown.

## Environment note (not an app bug)
The dev server on 5183 is started without `VITE_TURNSTILE_SITE_KEY` (and the local two-step key), so all portal pages show "Sign-in isn't available right now". Browser cases ran on a second server on 5184 started from the same worktree with those two variables.

## Fixed, re-tested
Codes panel on a released open-ended test (lead's fix): Make codes visible and working. I did not observe the pre-fix behaviour.
