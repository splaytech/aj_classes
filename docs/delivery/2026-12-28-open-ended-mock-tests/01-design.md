# Open-ended mock tests, by type of test

Saurabh, 28 Dec 2026: publish the NAPLAN Year 3 and Year 5 tests with no end date, start 9 am,
raise the website banner, free for AJ Classes families and $2 for everyone else, no leaderboard,
and never mention an end date. "Its configured based on type of test."

## Rules

1. The type of a mock test with components is its stream. NAPLAN is open-ended; every other type is
   unchanged. [ASSUMPTION: "type" means the stream tag.]
2. An open-ended test needs only an opening time. It stays open until an admin sets a closing date,
   which must be in the future. Emptying the closing date keeps it open again.
3. No page, card, banner or countdown shows a closing date while there is none, or says there is none.
   Admin pages do say "No closing date".
4. A taker (and their parent) sees the taker's own score once every component is submitted and
   marked, or once the test has closed. No answers, as for every test.
5. No leaderboard, rank or percentile for takers and parents, refused by the database too. Admins
   still see the full results table.
6. The banner names every test of the same type open at the same time, with that type's fee. A test
   with a closing date takes the banner over from an open-ended one while it is open or within 7 days
   of opening, so an always-open test never hides it.
7. The type is fixed when a test is released: changing the setting later doesn't alter a live test.

## How

- `private.mock_test_options.open_ended` holds the setting; the web copy is `MOCK_TEST_TYPE_RULES`
  (with the fee). A parity test keeps them equal.
- `mock_exams.open_ended` is set by the trigger from the stream while the test is a draft.
- "Never" is Postgres `'infinity'` in `closes_at` and `results_at`, so every existing time rule
  (cut-off, answer window, expiry sweep) works unchanged. The web turns `infinity` into null.
- `published_at` is never set on an open-ended test: results are ready per taker instead.

## Release order

Database first, then the website, then release the tests. Between the first two, an admin should not
open the NAPLAN drafts.
