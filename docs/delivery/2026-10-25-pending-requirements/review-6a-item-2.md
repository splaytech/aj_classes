CHANGES_REQUESTED

# Review 6a — item 2 test plan gate (`06-test-plan-item-2.md`, 106 cases)

- **Reviewer:** read-only, 2026-10-26. Read against 01 item 2, 03 §2, 05, review-5-item-2, 06-security-item-2, the seed, and code at `e178b17`.
- **Recorded by:** the team lead, from the Reviewer's hand-back.

The plan is well built. Every AC is traced, the permission matrices match the policies, most strings match the constants exactly, and safety is sound. Eight blocking problems stop the freeze, and every fix is a text change.

## Blocking
1. **E-59, §0 S1, §4 #1, §5 #1 contradict ruling (a).** The run must use the synthetic photos, or `$SCR/real/` if Saurabh supplies some.
   - Tag the case `[ASSUMPTION] synthetic`.
   - Expected: each photo ≤ 2097152 B, `Exif` 0, upright. The result is PASS or FAIL; never N/A.
   - Drop S1 from the §0 gate, and reword §4 #1, §5 #1 and the E-55 note to match.
2. **E-79 and E-80 must run immediately after E-71, before E-72.** E-76's `reset_work` and E-77's return would otherwise give a false PASS.
   - Remove `reset_work $UPLOAD` from E-80, because E-74 needs Isla's E-67 file.
3. **E-48 order.**
   - Straight after the 2 × 10 MB step, check that `<p1>` is in `unfinishedUploads`. Then STU deletes `<p1>` (1 removed), then the clean start.
   - Move the `image/svg+xml` upload before the 5-file step, or the 403 may come before the 415.
4. **E-20(g).**
   - (a) The RPC doesn't trim long names. Use 196 × `a` + `.pdf` (200 characters) → OK, and 197 × `a` + `.pdf` → `invalid_input`.
   - (b) Use a fresh object U3 uploaded by STU. After the OK register, call `student_remove_file` and then `st.mjs del` U3. UA stays untouched.
5. **E-33 sizes.** `worksheet.pdf` and the HTML-named copy are 15 B, which shows as "1 KB". `essay.docx` shows as "2 KB".
6. **E-08 test-file list.** Expect the 8 files from 03, plus `family-data.test.ts`, `email_outbox.test.sql`, `family-progress.test.ts`, `FileHandInForm.test.tsx` and `assignment-files.service.test.ts`, each next to its source. A missing file is a FAIL; record any extra files.
7. **E-63.** Hand in is now disabled while a file uploads (`7a90c98`).
   - Assert `toBeDisabled()` while the row says "Uploading…" and don't click it. Assert enabled after "Uploaded". Expect no unregistered objects.
   - Remove §6 watch point 2.
8. **Add E-107 to E-119** (table below), and update §3 and the AC coverage line. The plan then totals 119 cases.

## Non-blocking (do them)
9. **E-38** must not depend on E-39. Upload and register one file as STU through the API, then expect **Continue**, then `reset_work`.
10. **E-62** is woven into E-61. Either run them as one script or make E-62 self-contained.
11. **E-22.** FA's size must equal the size recorded in E-13. Give FA's source as `:2048` in E-13.
12. **E-47.** The browser now refuses a 0-byte file before upload, with "This file is empty. Check it opens, then add it again." and 0 Storage POSTs; see E-118. Remove §6 watch points 1 and 3.
13. **Write ruling (b) into the plan.**
    - Add known non-bug 15: Storage lets a reader who can already read a file ask for a longer link lifetime. AC-2.11 is met by the app asking for 60 s (E-86). Security R5 is accepted.
    - E-88 passes if ISL is refused and the STU and TUT lifetimes are recorded.
    - Remove §6 #4 and close §5 #3.
14. **E-05:** add the check `grep -c 'errors.imageTooLarge' apps/web/src/lib/work-files.test.ts` ≥ 2 (ruling c).
15. **E-05:** add `FileHandInForm.test.tsx` and `assignment-files.service.test.ts` to the files it expects.
16. **Fix commits.** At freeze, set `FIX` to the last fix commit (`a36e1bb`) and list `1a62f44`..`a36e1bb` in the TSR header.
    - Process note: the plan was committed inside the Developer's `b005750`. From now on, plan edits go in their own `docs(delivery)` commit.
17. **Wording question for Saurabh.** After hand-in, Remove in a stale tab shows `alreadySubmitted`, which says "answers can't change". Record it in the TSR.

## Cases to add
| ID | From | Case | Expected |
|---|---|---|---|
| E-107 | review-5 #1 | A transparent PNG (`ffmpeg … color=c=black@0.0 … clear.png`) uploaded by STU; decode the pixels at (0,0) and the centre | Stored as `image/jpeg` named `clear.jpg`; every channel ≥ 250 |
| E-108 | review-5 #2 | (a) Download after a service deletes the object; (b) Remove on an unfinished row after an API hand-in | (a) `notFound` text, not `fileNotAllowed`; (b) `notAllowed`, and the object stays; `reset_work` afterwards |
| E-109 | review-5 #3 | The delete dialog on a file hand-in, an online draft and a paper assignment | Text exactly: "It will be removed with all its marks and feedback, its attachments and every file students handed in. This cannot be undone." |
| E-110 | review-5 #4 | Throttle the Storage POST by 4 s. Check Hand in on the file hand-in, then on online `$FRACQ` | File hand-in: disabled, then enabled; `nobj` = `rows`. Online: record whether Hand in is enabled during the upload (`MyFilesCard` at `student-assignment.tsx:121` gets no `onBusyChange`). Raise a bug if an orphan results |
| E-111 | review-5 #5 | After E-82, `nobj <T7>/` after each refused caller; repo check of the order and the ADR-0003 amendment | Unchanged; `serviceClient()` comes after the `deleted.data` check |
| E-112 | S1(a) API | Register the unsafe names (RLO, BEL, NEL, DEL, RLM, LRI, `/`, `\`); then the allowed names `Aarav’s working – Q1 ✓.pdf` and `👩‍🏫 notes.pdf`; then the staff RLO name | Unsafe → `invalid_input`; allowed → OK; staff RLO → `invalid_input`; clean up |
| E-113 | S1(a) browser | `setInputFiles` with `answers‮gnp.pdf` and `a\b.pdf`, as STU and as TUT | The `WORK_FILES.errors.unsafeName` text exactly; 0 Storage POSTs |
| E-114 | S1(b) | A PDF named `answers.exe`, a PDF named `report`, `scan.pdf` typed `image/png`, and a DOCX named `essay.pdf`; Download each | `suggestedFilename`, `download=` and `Content-Disposition` read `answers.pdf`, `report.pdf`, `scan.png`, `essay.docx`; the same for TUT |
| E-115 | S5 | Edge-runtime logs after E-81 to E-83, plus a repo grep for `console.` | 0 path matches; the leftover line carries `assignmentId`, `name` and `statusCode`; no `console.log`. Say that a real leftover can't be forced locally |
| E-116 | S6 | App uploads (STU PDF, STU photo, TUT attachment); `metadata->>'cacheControl'`; the download's `Cache-Control` | `max-age=0` (exclude `st.mjs` objects); no `max-age=3600` header. The hosted check is in go-live §7b |
| E-117 | 03 §2.4 | Extend E-85 with an unregistered UX; after XR, `student_remove_file FX` and `del UX`; after the restore, remove both in the UI | `not_found`; `200 []`; nothing changes; after the restore, both removals work |
| E-118 | 0-byte | Pick `empty.pdf` and `empty.jpg` in the browser; register a `:0` object through the API | The empty message exactly (not `photoUnreadable`); 0 POSTs; API → `file_empty`; clean up |
| E-119 | S3 | `grep -c` in `build/client/privacy/index.html` for the 3 new fragments and the old "photos or PDFs of their work" | 1, 1, 1, **0**; `privacy.test.tsx` passes |

## Checks
- **ACs:** all traced. Error codes, response shapes, limits and seed facts are verified.
- **Fixtures:** restored. The hidden-order problems are findings 2, 3, 4(b), 9 and 10.
- **Safety:** passes.
- **Rulings:** (a) is broken (finding 1), (b) is missing (finding 13), (c) is consistent (finding 14).
