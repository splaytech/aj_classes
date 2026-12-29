# TSR: open-ended mock tests by type (independent run, 28 Dec 2026)

Build: branch feature/open-ended-mock-tests, HEAD eb241ed plus the lead's uncommitted edits to
`admin-mock-exam.tsx` (codes panel) and `mock-launch.constants.ts` (fee sentence), present for all web cases.
Stack: throwaway Supabase (API 127.0.0.1:56321). Web: my own dev server on http://localhost:5184 (PID 30846, started by me).
Why not 5183: that server has no `VITE_TURNSTILE_SITE_KEY`, so every portal page says "Sign-in isn't available right now".
Sessions were injected into localStorage from real GoTrue logins (admin with real TOTP, aal2); the login form itself was not driven.
Scripts and screenshots: /private/tmp/claude-501/s/217525651310/scratchpad/oe-tests/ (shots/). Request guard aborted 0 non-local hosts.
Times: machine is Melbourne time; fixtures were made with trigger-disabled SQL only to move time (closing in the past), noted per row.

Totals: 51 PASS, 0 FAIL, 4 NOT RUN, 3 observations (bugs.md, none blocking).

| ID | What | How checked | Result | Evidence |
|----|------|-------------|--------|----------|
| DB1 | Full pgTAP suite | `supabase test db` | PASS | 44 files, 2858 tests, Result: PASS |
| DB2 | Migration over existing rows | reset to 20261225100000; 2 NAPLAN drafts (null dates), selective draft, released selective, released NAPLAN finite, released NAPLAN closed+published, with attempts; `migration up --local` | PASS | NAPLAN drafts became open_ended=t, closes/results infinity; selective draft unchanged (null); all 3 released rows keep open_ended=f, dates and published_at identical |
| DB3 | Legacy finite NAPLAN keeps old rules | RPC as student | PASS | closed legacy: rank 1 + leaderboard rows; unclosed legacy: pending, leaderboard 404 |
| DB4 | New functions not callable by clients | has_function_privilege; RPC via REST | PASS | mock_results_ready_for, mock_show_results_to, mock_exam_summary: anon/authenticated/public = false; REST returns PGRST202 |
| DB5 | Grants of replaced functions | pg_proc grants | PASS | public notice: anon+authenticated only; the rest: authenticated only; anon calls give 401 |
| DB6 | Leaderboard of an open-ended test, by RPC | student, user, parent (own child, other child), tutor, admin, anon, unknown id | PASS | 404 not_found for taker/parent roles; tutor/admin 403 not_taker; anon 401; same reply as unknown id |
| DB7 | Rank/percentile in result | mock_exam_result, parent_mock_result, parent_mock_results | PASS | ranked=false, rank=null, percentile=null; no answers keys in payload |
| DB8 | Someone else's score | parent_mock_result for other child; student calling parent_mock_result; user on exam not taken; user calling parent_mock_results | PASS | all 404 not_found |
| DB9 | Result timing, open-ended | 1 of 2 components submitted; then all | PASS | published=false then published=true with own score only; closed exam gives parent (1 component cut) a ready result |
| DB10 | Admin results RPC roles | admin / tutor / student | PASS | admin full table with rank; tutor, student 403 not_admin |
| DB11 | Write open_ended through REST | admin PATCH and POST, student, tutor, anon, admin aal1 | PASS | admin 403 permission denied (no column grant); student/tutor/aal1 PATCH 200 with [] (RLS); anon 401 |
| DB12 | Write 'infinity' through REST | admin on released selective closes/results; released OE closes/results; draft selective (pgTAP) | PASS | closes infinity on selective: 400 mock_closing_earlier; results infinity on selective: see OBS-1; on OE results forced to infinity; OE closes 'infinity' = stays open |
| DB13 | Closing rules on released OE by REST | past, before opening, +2d, null, +2d, +1d, +3d, infinity; opens_at changes; title and stream change | PASS | past/before opening: mock_closes_in_past; set/forward/null/infinity accepted; opens_at: mock_opening_fixed; title/stream: mock_released |
| DB14 | Really closes | OE closed (trigger-disabled SQL moved time); parent had a running component | PASS | save/start after close: mock_closed; phase closed; never-started user: 404/403; leaderboard still 404 |
| DB15 | Public notice function | anon call | PASS | closes_at null for open-ended, finite for others, stream returned, ones with a closing date listed first (scenario E) |
| A1 | Admin creates/edits NAPLAN draft | UI | PASS | draft page says "Set the opening date." only; Dates: "No dates yet." |
| A2 | Stream NAPLAN vs Selective changes date fields | UI Edit details | PASS | Selective: Opens, Closes, Results date + results hint; NAPLAN: Opens, Closes (open-ended hint), no Results field |
| A3 | Switch type back and forth with dates typed | UI | PASS | typed opens/closes/results kept for opens and closes; saved NAPLAN has results_at=infinity, closes kept |
| A4 | Release with only an opening date | UI | PASS | Release enabled; released page "Opens ..., No closing date"; DB closes/results infinity |
| A5 | Codes on a released open-ended test (lead's fix) | UI: needs-code NAPLAN, release, Make codes (3) | PASS (re-tested) | panel text "Each code unlocks this test for one person, once. ...", Make codes visible, 3 codes made and listed (DB count 3). I never saw the old broken panel |
| A6 | Change dates on released OE | UI: past, +3d, bring forward +1d, remove, +2d | PASS | past: alert "closing date and time must be in the future"; others save; remove gives infinity (DB checked) |
| A7 | Released selective: closing rules unchanged | UI | PASS | clearing closing: "Enter a full date and time"; earlier closing: "closing time can only move later" |
| A8 | Admin results page | UI, OE and selective | PASS | OE: ranks, percentile "–", note about own scores; no infinity/Invalid Date/null |
| A9 | Admin list wording | UI | PASS | OE "No closing date"; drafts "Dates not set"; no bad strings |
| T1 | Before opening (student, 1280+375) | UI | PASS | "Opens Tue 29 Dec ... 9:00 am", nothing started; no closing/rank words |
| T2 | Open, locked by code | UI | PASS | "Enter your code" panel, components locked |
| T3 | Unlocked | UI with real code | PASS | components with Start |
| T4 | Component in progress with timer | UI 375 | PASS | "Time left 19:59"; exam page shows "In progress / Resume / Submit N2 Numeracy first." |
| T5 | One submitted | UI 375 | PASS | Submitted/Not started; list card "1 of 2 components submitted" |
| T6 | All submitted then result | UI 375+1280 | PASS | "You've submitted every component. View result"; result: Final score only |
| T7 | Result mid-way (user) | UI 375+1280 | PASS | "The score shows here once every component is submitted and marked." no date |
| T8 | Component scores when enabled | UI student | PASS | table with score and weighting, no rank |
| T9 | Leaderboard URL typed directly | student, user, parent child page | PASS | "Not found" page at 1280 and 375 |
| T10 | Forbidden words on open-ended pages | scripted scan of list card, exam, result, leaderboard pages: infinity, Invalid Date, null, undefined, NaN, rank, percentile, leaderboard, closes/closing/closed | PASS | none found on any open-ended test page (finite and legacy cards excluded on purpose) |
| T11 | Parent view of child | UI 1280+375 | PASS | child result shows own score; other child 404 "Not found"; child page "View result" only when ready |
| T12 | Signed-up user | UI | PASS | list, exam, result as student; code note present |
| T13 | No horizontal overflow | scrollWidth - innerWidth on every snapped page | PASS | 0 at 1280 and 375 for all |
| T14 | Closing date set then closes | UI cards after admin sets closing; then time moved | PASS | with date: "Closes Wed 30 Dec, 10:31 pm" on card and exam page, result still own score only, leaderboard 404; after close: "This mock test has closed." / "Closed", results ready |
| B1 | Banner: nothing live | home 1280+375 | PASS | no banner element |
| B2 | Banner: before opening | home | PASS | "Mock test opens Tuesday 29 Dec, 6:32 pm", countdown to opening, $2, no closing text |
| B3 | Banner: two NAPLAN open | home | PASS | "Mock tests open now / NAPLAN Year 3 · NAPLAN Year 5", $2, no clock |
| B4 | Banner: two NAPLAN before opening (same time) | home | PASS | "Mock tests open ...", both titles, countdown to opening. (Different opening minutes list only the first: OBS-3) |
| B5 | Banner: selective with closing date also live | home | PASS | selective takes over: "Closes Thursday 31 Dec", "Closes in" clock, $5 |
| B6 | Banner: one NAPLAN open | home | PASS | "Mock test open now", $2, no clock |
| B7 | Banner overflow and console | 1280, 375, all scenarios | PASS | overflow 0; 0 console errors (except one dev-server "Outdated Optimize Dep" on first load, re-run clean) |
| R1 | Selective: dates required | UI | PASS | draft needs "opening and closing dates"; Release disabled with opens only; results date defaults to next weekday 11:59 pm |
| R2 | Selective: closing shown, results timing | RPC | PASS | result pending until results date (published=false), after: rank 1/2, percentile null (2 takers) |
| R3 | Selective: leaderboard and rank | RPC | PASS | leaderboard rows with highlighted; parent for own child 200, other child 404 |
| R4 | Selective: banner/fee | home | PASS | $5 |
| C1 | Code note, user | UI | PASS | "To take a mock test you need a code. A code costs $5, or $2 for a NAPLAN test. Pay using PayID and put your payment code, shown on your home page, in the payment description. We will email you the mock test code." |
| C2 | Code note, parent | UI | PASS | "...contact AJ Classes or pay using PayID with your payment code. A code costs $5, or $2 for a NAPLAN test." Student not shown it |
| N1 | Login form on dev server | not driven (no Turnstile key on either server, widget is external) | NOT RUN | sessions injected |
| N2 | Written (marked by hand) answers on an open-ended test | pending-until-marked path | NOT RUN | only choice questions built |
| N3 | Production build / hosted / Saurabh's phone | | NOT RUN | |
| N4 | Expiry sweep / cron over infinity values | not exercised beyond close case (DB14) | NOT RUN | |

Stack left at migration 20261226100000 with "NAPLAN Year 3" and "NAPLAN Year 5" released and open (no closing date, no code needed), other released tests set closed. Test users have attempts on some tests.

## Lead's note, 28 Dec 2026

- Recounted by script: 51 PASS, 0 FAIL, 4 NOT RUN.
- N2 and N4 were not driven by the Tester. `mock_exam_open_ended.test.sql` checks both in the
  database (an unmarked written answer holds the score back; the sweep closes an attempt when there
  is no closing date).
- N3: the production build passes on the final code. Hosted and real-phone checks are still to do.
- The Reviewer found that a released open-ended test hid Make codes. Fixed with a test that failed
  first, then re-tested by the Tester in the browser.
