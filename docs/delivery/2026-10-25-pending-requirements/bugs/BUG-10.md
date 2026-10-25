# BUG-10 — Non-ASCII file names download with percent-escapes in the name

- **Found:** 2026-10-26, `/test-and-ship` item 2, round 1, case E-49 · **Build:** `feature/homework-file-uploads` @ `4bb9095` (code `6aa1715`)
- **Severity:** Minor. Nothing leaks and the file content is right, but the saved file is named `Aarav%E2%80%99s working %E2%80%93 Q1 %E2%9C%93.pdf` instead of `Aarav’s working – Q1 ✓.pdf`. Any name with a curly apostrophe (the macOS/iOS default), an accent, an en dash, emoji or a non-Latin script is affected, for students, parents and tutors. ASCII names are fine.

## Steps to reproduce
1. Local stack, dev server on :5173. Sign in as `student@local.test`.
2. Open `/portal/student/assignments/<Worked solutions: fractions (upload)>`, add a PDF named `Aarav’s working – Q1 ✓.pdf`.
3. Click **Download** on it.

## Expected
The browser saves it as `Aarav’s working – Q1 ✓.pdf` (E-49; AC-2.12, files are offered as downloads under their own name).

## Actual
- Saved as `Aarav%E2%80%99s working %E2%80%93 Q1 %E2%9C%93.pdf` (Chromium `suggestedFilename()`).
- The GET the app navigates to carries `download=Aarav%25E2%2580%2599s+working+%25E2%2580%2593+Q1+%25E2%259C%2593.pdf` (encoded twice).
- Storage then answers `Content-Disposition: attachment; filename="Aarav%E2%80%99s working %E2%80%93 Q1 %E2%9C%93.pdf"; filename*=UTF-8''Aarav%25E2%2580%2599s…`.
- Control: the same object signed by hand and fetched with `download=<encodeURIComponent(name)>` gives the correct `filename*=UTF-8''Aarav%E2%80%99s%20working%20%E2%80%93%20Q1%20%E2%9C%93.pdf`, so Storage itself is fine.

## Likely cause
`@supabase/storage-js` 2.117.2 `createSignedUrl` builds the query with `URLSearchParams` (which percent-encodes the name) and then runs `encodeURI` over the whole URL, which encodes the `%` signs again. `getFileDownloadUrl` in `apps/web/src/services/assignment-files.service.ts` passes `{ download: downloadName(…) }` straight to it.

## Suggested fix
In `getFileDownloadUrl`, call `createSignedUrl(path, 60)` with no `download` option and append `&download=${encodeURIComponent(downloadName(fileName, mimeType))}` to the returned `signedUrl` yourself (one encoding). Add a service unit test with a non-ASCII name that asserts the `download` parameter decodes once to the exact name. Check E-49, E-86, E-114 and E-121 again afterwards.

## Evidence
`docs/test-reports/2026-10-26-feature-homework-file-uploads/evidence/` — `p5.log` (E-49), `e49b.log` (request and header capture).

## Status
**FIXED** in `53a08e7`, verified in gate round 2 on `feature/homework-file-uploads` @ `5dbb72c` (code `4817dc7`), 2026-10-26: E-49 (and E-86, E-114, E-121): `Aarav’s working – Q1 ✓.pdf` saves under exactly that name; `download=` is encoded once.
