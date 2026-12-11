# Test summary: mock test percentile (11 Dec 2026)

Run on a throwaway local Supabase (its own ports), because the shared local database holds released
mock tests that the pgTAP suites cannot delete.

| Check | Result |
|-------|--------|
| pgTAP, 35 files, 2442 tests | pass |
| Web unit tests, 133 files, 1368 tests | pass |
| `pnpm check` parts: format, lint, typecheck, tests, build | pass (build with a local `.env.local`) |
| Browser, seeded student, open test, 12 other attempts, 4 of 10 | "So far ... higher than 16%" (2 of 12 lower) |
| Browser, closed test, 9 of 10, mobile width | "You scored higher than 75%" (9 of 12 lower) |

Not run: end-to-end suite, Flutter app, anything on staging or production.

Release order: apply `20261211100000_mock_test_percentile.sql` before the web build goes out. A web
build without it shows "will show here once enough people have taken this test" on open tests.
