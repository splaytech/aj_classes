CHANGES_REQUESTED

# Review 5 — item 2, homework file uploads (round 1)

- **Scope:** `develop...feature/homework-file-uploads` (`ed8d909`..`2cf8598`)
- **Read against:** 01 item 2 (AC-2.1–2.16), 03 §2, 05 D1–D12, ADR-0003
- **Checks:** run on a detached worktree. `format:check`, `lint` and `typecheck` pass; `pnpm test` 446/446. Not run: `db:test`, `test:functions`, the stack and E2E.
- Recorded by the team lead from the Reviewer's hand-back.

## Blocking
1. **`apps/web/src/lib/photo.ts:83-86` (`prepareWorkPhoto`): a transparent PNG becomes black when re-encoded to JPEG.** Tutors and parents then get a black rectangle. The student never sees a preview, so nobody finds out until marking, when the work is already locked.
   - Fix: fill the canvas white before `drawImage`, with the colour as a constant in `WORK_FILE_LIMITS`.
   - Test: a `photo.test.ts` case with a mocked context, asserting the fill happens before the draw.

## Non-blocking (fix in the same pass)
2. **`assignment-files.service.ts:48-54` (used at `:165` and `:181`): failed downloads show the wrong message.** `storageErrorKey` maps any status other than 413/415 to `fileNotAllowed` ("…already handed in, or it has 5 files"). Signing and removal then show that text on a 404. Fix: keep that mapping for uploads only; signing and removal should map to `notFound` / `notAllowed`.
3. **`portal.constants.ts:954`: the delete warning doesn't mention files.** Deleting an assignment also deletes the attachments and the students' handed-in work, and that can't be undone. Fix: say so in the warning.
4. **`FileHandInForm.tsx:56`: Hand in is enabled while an upload is still running.** Handing in then leaves an orphan object. Fix: `FilesCard` reports when it's busy, and Hand in is disabled while it is.
5. **`functions/assignment-files/index.ts:30-44`: the function lists objects before deleting.** Optional: list after a successful delete, with a one-line note in ADR-0003.
6. **The `PRIVACY` sentence says "photos or PDFs", but Word files are accepted too.** This wording is Saurabh's to approve (B17).

## Focus areas: all sound
- **Migration:**
  - `search_path` is pinned everywhere.
  - Grants are revoked or granted correctly; `assignment_storage_objects` is service_role only.
  - Storage policies match 03, with no update or anon policy.
  - The hard cap is serialised by `for update`.
  - A file hand-in submit is never auto-returned.
  - Cascades are correct.
- **Recreated family functions:** only the intended changes. Item 3's functions are untouched (pgTAP checks 42501).
- **Edge function:**
  - The JWT is verified and the user must be signed in.
  - RLS on the caller's own client decides what can be deleted.
  - The service key is used only after the delete succeeds.
  - Removal runs in batches of 100, retried once.
- **Web:**
  - Signed links last 60 s.
  - Downloads are served as attachments.
  - File names render as text.
  - EXIF is stripped.
  - Family reads go through `getFamilyClient`.
  - Repo rules are met.
- **Tests:** good AC coverage. Two gaps: finding 1, and no test that the switch locks once published.
- **D1–D12:** all acceptable. Re-check the D1 migration timestamp against hosted at release.

## Release note for Saurabh
`deleteAssignment` now calls the `assignment-files` function. Deploy the migration and the function together, before the web app.

---

# Round 2 — APPROVED (`2cf8598..a36e1bb`)
The worktree run of `format:check`, `lint`, `typecheck` and `pnpm test` (468/468) is clean. Every round 1 finding and security finding is fixed and tested:
- **R1-5:** the service role can still list by prefix once the row is gone, and the new order closes the list-then-upload race.
- **R1-6:** the change doesn't block any legitimate removal.
- **S1a:** the SQL and browser checks for unsafe file names cover the same ranges.

Non-blocking findings:
1. `assignment-files/index.ts:41-45`: if listing fails after the delete, the function returns a 500 and logs no `assignmentId`. It should catch the error, log it in the S5 format, and return success with `leftoverObjects`. Needs a function test.
2. `03-design.md` §2.5 steps still show the list-then-delete order and the old log line.
3. The ADR-0003 amendment gives the wrong reason. It should state the real gains and the downside from finding 1.
4. `FileHandInForm.tsx:63`: Hand in stays enabled while a file is being removed (optional fix).
5. `downloadName` treats anything after the last dot as an extension, so "Chapter 3.2 notes" downloads as "Chapter 3.docx" (optional fix).

**Team-lead disposition:** the Developer does all five now, plus the online-work Hand-in busy gap the 6a review flagged (`MyFilesCard` at `student-assignment.tsx:121`), so the build under test is final.
