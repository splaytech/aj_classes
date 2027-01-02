# BUG-11 — A .docx or .pdf whose type the system leaves empty can't be uploaded

- **Found:** 2026-10-26, `/test-and-ship` item 2, round 1, case E-42 · **Build:** `feature/homework-file-uploads` @ `4bb9095` (code `6aa1715`)
- **Severity:** Major. AC-2.4 / 03 §2.6 name this case ("DOCX-with-empty-type"), and it's common: several Windows and Android set-ups hand the browser a `.docx` (sometimes a `.pdf`) with `type === ''`. The student can't hand the file in, and is told the wrong thing: "This type of file can’t be added. Use a PDF, a Word document (.docx)…" for a `.docx`.

## Steps to reproduce
1. Local stack, dev server on :5173. Sign in as `student@local.test`, open the seeded file hand-in.
2. Pick a `.docx` whose `File.type` is `''`. In Playwright: build `new File([bytes], 'essay.docx', { type: '' })`, put it in a `DataTransfer`, set it on the file input and dispatch `change`. Confirm `input.files[0].type === ''`.
3. Repeat with `worksheet.pdf` with an empty type.

## Expected
The browser check accepts it by extension (`workFileType` → the DOCX/PDF type, which it does), it uploads with that type, and it's stored as `application/vnd.openxmlformats-officedocument.wordprocessingml.document` (or `application/pdf`), named `.docx` / `.pdf` (E-42).

## Actual
- The browser check passes and the upload is sent (1 Storage POST per file).
- Storage refuses it with HTTP 400 (type), and the row shows "This type of file can’t be added…" with Try again.
- Nothing is stored. The console shows 2 × `Failed to load resource … 400`.
- The unit tests pass, because they mock the upload.

## Likely cause
`addFile` in `assignment-files.service.ts` calls `upload(path, file.blob, { contentType: file.type, … })`. For a `Blob` body, storage-js 2.117.2 builds multipart `FormData` (`append('', blob)`) and **ignores** `contentType`, so the part carries the blob's own empty type and Storage sees no allowed MIME type. Photos aren't affected, because they're re-encoded into a JPEG blob that has its type.

## Suggested fix
In `prepareWorkFile` (or just before the upload), make sure the blob carries the type it'll be stored as, e.g. `blob.type === type ? blob : new Blob([blob], { type })`. Add a test that the uploaded body's type equals the prepared type for an empty-type `.docx` and `.pdf`, then re-run E-42 in the browser.

## Evidence
`docs/test-reports/2026-10-26-feature-homework-file-uploads/evidence/` — `p5.log`, `p5b.log` (E-42), `e42b.log` (row text, 2 POSTs, console).

## Status
**FIXED** in `53a08e7`, verified in gate round 2 on `feature/homework-file-uploads` @ `5dbb72c` (code `4817dc7`), 2026-10-26: E-42: an empty-type `.docx` and `.pdf` both upload and are stored as DOCX / PDF, 0 console errors.
