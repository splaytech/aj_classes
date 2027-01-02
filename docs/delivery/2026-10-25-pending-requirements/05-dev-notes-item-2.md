# 05 — Developer notes: item 2 (Homework file uploads)

> **Stage:** 5 of /deliver (Developer) · **Date:** 26 Oct 2026 · **Branch:** `feature/homework-file-uploads`
> (cut from `develop` @ `fb738ea`, which has items 1 and 3)
> **Input:** [03-design.md](03-design.md) §2, [04-plan.md](04-plan.md) §2 rules 1–3 and §5
> (T2.0–T2.13), ADR-0002, ADR-0003.
> **Next:** T2.14 (team lead): Reviewer → Tester + Security → `/test-and-ship` steps 0–5.1 only.
> **Held:** nothing is merged or pushed. The branch stays local until Saurabh approves B3
> (Supabase Pro), because `deploy.sh` would put the bucket and table live (04 §2 rules 1–2).

Everything ran against the **local** stack only (API `:55321`, DB `:55322`, local Storage).
The hosted project was never touched: no `supabase link`, `db push` or `functions deploy`.
`supabase/.env.deploy` was never read. `deploy.sh` was only edited, and checked with `bash -n`.
It was never run.

## 1. Tasks

| Task | Status | Evidence |
|---|---|---|
| T2.0 Branch + migration file | Done | `supabase migration new` made `20261025134709_assignment_files.sql`, which already sorts after item 3's `20261025110100`, so no rename was needed |
| T2.1 The flag | Done | Steps 1–3 + their grants; seed file hand-in; pgTAP AC-2.2 and AC-2.8 |
| T2.2 Table, bucket, policies, RPCs, submit, family functions | Done (D1–D4) | Steps 4–12. `assignment_files.test.sql`: 142 tests. `family_portal` and `email_outbox` still green. Mutation check: letting `in_progress` through the read rule fails 5 visibility tests |
| T2.3 File hand-in in the web app | Done (D5, D6) | `assignments.test.ts` (+3); browser: switch on a new draft, locked once published, "Upload your work" chip, every student and parent page loads |
| T2.4 File checks, photo compression | Done (D7) | `work-files.test.ts` (17), `photo.test.ts` (4), `auth-errors.test.ts` (+8) |
| T2.5 Tutor attachments | Done | `FilesCard.test.tsx` (14); browser: tutor attaches 2 PDFs (one named `<img src=x onerror=alert(1)>.pdf`, shown as text), downloads, removes after confirming; student and parent download the attachment |
| T2.6 Student hand-in | Done (D8) | Browser: paper has no upload control and shows "No files attached"; online work takes optional files; Hand in is disabled with no files and asks before handing in; files lock afterwards. `family-data.test.ts` (1) |
| T2.7 Tutor marking | Done | Browser: Files column (2 for Aarav, blank before hand-in); file list with Download; mark field only with a maximum; 21 refused; 18 saved; then cleared and returned, so the student sees "No mark" (stored mark `null`); online return unchanged with "No files handed in" |
| T2.8 Parent view | Done | Browser: the child's files once handed in, Download works, no Remove or upload; none while in progress |
| T2.9 Delete via edge function | Done (D9) | Browser: tutor deletes an assignment with a file, same flow, 1 `POST /functions/v1/assignment-files`, row and object gone. `bash -n deploy.sh` OK |
| T2.10 Real Storage API script | Done (D10) | `test-assignment-files.mjs`: 32 checks (3 unit + 29 end to end) |
| T2.11 Item 3 cross-check | Done | `email_outbox.test.sql` (+5): a file hand-in returned by staff queues the student and both active parents |
| T2.12 Privacy + docs | Done | `privacy.test.tsx` (+1); `arch.md`, r3b `design.md` D6, `budget.md` §4, release-3 `PRP.md`, `supabase/README.md` |
| T2.13 Full check + manual passes | Done | §2, §3 |
| T2.14, T2.15 | Not mine | Team lead and Tester |

## 2. Commits and full check

1. `ed8d909` feat(assignments): add the file hand-in flag with its draft-only guards
2. `7642afa` feat(assignments): store homework files in a private bucket with status-based access
3. `e5493ef` feat(assignments): let tutors set a file hand-in and show it to students
4. `1bf06c7` feat(files): check and shrink homework files in the browser before upload
5. `3bd29ec` feat(files): let tutors attach files to an assignment
6. `137cb62` feat(files): let students upload and hand in their work as files
7. `c0aefca` feat(files): show handed-in files to tutors and mark a file hand-in
8. `89d2886` feat(files): show parents the attachments and their child's handed-in files
9. `4745fa8` feat(files): delete an assignment's stored files with it
10. `34fa1c4` test(files): check homework uploads against the real Storage API
11. `540eac5` test(email): a returned file hand-in emails the student and parents
12. `fc571db` docs(files): add the uploaded-work Privacy sentence and document item 2
13. This file and the T2.13 tick (docs commit).

The full check was run after `pnpm db:reset` and the two local exports (03 §1.6):
`pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && VITE_APP_ENV=production pnpm build && pnpm db:test && pnpm test:functions`
→ **exit 0**.

| Step | Result (before item 2) |
|---|---|
| `format:check`, `lint`, `typecheck` | Pass, 0 problems |
| `test` | **53 files, 446 tests** (49, 390) |
| `VITE_APP_ENV=production pnpm build` | Pass; no hosted project ref in the built JS |
| AC-1.12 / AC-2.16 bundle check | Prints only `done` |
| `db:test` | **14 files, 601 tests, PASS** (13, 454) |
| `test:functions` | **201 `ok`, 0 failed**: account-admin 49, leads 30, notifications 90, assignment-files 32 |
| E2E (`~/dev/work/aj_classes-e2e` @ `488dde1`, against this branch) | **9/9**, 0 `e2e-%` rows left |

## 3. Manual passes (T2.13)

These were scripted in **Google Chrome 155** through Playwright (`channel: 'chrome'`, headless),
with a 360 × 780 mobile viewport (touch, 2× pixels). Claude in Chrome wasn't available. Earlier
task checks used Playwright's Chromium on the dev server at :5173. The scripts are in the
scratchpad (`…/scratchpad/pw/t2*.mjs`).

**AC-2.5: stored photo sizes.** `[ASSUMPTION]` I had no real phone photos, so I made three
synthetic 4000 × 3000 JPEGs (12 MP) with gradients, ruled lines, strokes and noise, so they
compress like photos. Photo 1 also carried a GPS EXIF block. They were uploaded through the
browser to a file hand-in. The stored sizes come from `storage.objects.metadata.size`, the
value Studio shows:

| File | As picked | Stored | Notes |
|---|---|---|---|
| photo-1.jpg | 5,301,392 B (5.1 MB) | **602,721 B (0.57 MB)** | 2000 × 1500 JPEG; no `Exif` block left, so the GPS is gone |
| photo-2.jpg | 5,645,198 B (5.4 MB) | **651,504 B (0.62 MB)** | |
| photo-3.jpg | 5,899,973 B (5.6 MB) | **687,266 B (0.66 MB)** | |

All three are ≤ 2 MB. **Real phone photos are still unverified.** A real 12 MP photo has more
detail than these, so expect larger stored files (still well under 2 MB at 2000 px and quality
0.8).

**AC-2.15: 360 px and HEIC.**
- Each page was measured for sideways overflow, which was **0 px** on all of them:
  - student hand-in, empty and then with 3 files plus a refusal;
  - student handed in, in dark mode (background `rgb(11, 18, 32)`);
  - tutor assignment page with an attachment;
  - tutor submission page;
  - parent page.
- Each page's main control (Add files, Hand in, Mark, Download) sits inside the 360 px width.
- No console errors.
- A real `.heic` (made with `sips` from photo 1) is refused with the `heicUnsupported` message
  in Chrome, and nothing is uploaded.

**Not caused by item 2:** at 360 px the existing "DEV" badge overlaps the start of the signed-in
name in the portal header ("…rav Demo"). Every portal page has this, and it's dev builds only.
I left it alone.

## 4. Deviations from 03 and `[ASSUMPTION]`s

- **D1. Migration name.** It's `20261025134709_assignment_files.sql`, made by `migration new`
  as 04 §2 rule 3 says, not 03's `20261025100000`. Re-check it against hosted at release (T2.15).
- **D2. Two small shared SQL helpers.**
  - `private.register_assignment_file(…)` holds the steps both register RPCs share (03 §2.2:
    staff steps 4–8, student steps 6–9).
  - `private.file_json(assignment_files)` builds one file's JSON for the view.
  - Both are revoked from `public`, `anon` and `authenticated`. The behaviour and errors are as
    in 03.
- **D3. `staff_remove_attachment`** is one `delete … returning` with the manage check in its
  `where`, so any other row gives `not_found`.
- **D4. Family functions.** I diffed the live local definitions first. Item 3 left
  `assignments_for_student`, `student_assignments`, `parent_child_assignments` and
  `assignment_view` unchanged from `20261007090321`, so their bodies are those plus the new
  column and keys. `parent_child_assignment` (item 3's `42501`) and `check_assignment_result`
  (item 3's BUG-5 version) are **not** recreated. Both depend only on `assignment_view`'s jsonb,
  so they keep item 3's behaviour. A pgTAP case checks `parent_child_assignment` still raises
  `42501` for another parent.
- **D5. Assignment kind lives in constants.** `ASSIGNMENT_KINDS` / `AssignmentKind` are in
  `online-assignments.constants.ts`, next to `QUESTION_KINDS`, because
  `PUBLISHING.confirmPublishText(className, kind)` needs the type and constants don't import
  from `lib`.
- **D6. Dialog details.**
  - The switch shows on a new assignment and on any assignment with no questions. It is
    disabled with `fileHandinLocked` once published.
  - `[ASSUMPTION]` Published work **with questions** shows no switch, rather than a disabled
    one, because it could never be a file hand-in.
  - The max-mark hint now says "For paper homework and file hand-ins…".
  - New `PUBLISHING.draftNoteFileHandin`, because the existing draft note tells the tutor to
    "add questions".
- **D7. File checks.**
  - The extension fallback also covers `.heic`/`.heif`, which sometimes arrive with no type.
  - Names over 200 characters are shortened in the browser, keeping the extension, because the
    database refuses them.
  - `[ASSUMPTION]` `FilesCard` counts unfinished uploads toward the 5-file limit, because each
    one uses a Storage slot until removed. Otherwise the 6th pick would reach Storage and be
    refused with the less helpful `fileNotAllowed`.
- **D8. Extra text and component.**
  - `WORK_FILES` gained `noFilesYet`, `confirmHandInText(count)`, `preparing`,
    `unfinishedName`, `downloadFile` / `removeFile` (aria labels) and `sizeKb` / `sizeMb`.
  - `SUBMISSION_PAGE` gained `notSubmittedFiles` and `overallMarkHint`.
  - `MyFilesCard` (in `FileHandInForm.tsx`) is the student's editable card, shared by the file
    hand-in and online work.
  - `FilesCard.onChanged` is optional, because read-only lists never reload.
- **D9. Edge function shape.**
  - The batch removal is in `assignment-files/remove.ts` with Storage passed in, so Node tests
    it, as item 3 did with `batch.ts`.
  - `_shared/auth.ts`: `requireActiveAdmin` now calls the new `requireSignedIn`. Same checks;
    the account-admin script (49) passes.
  - `auth-errors.ts` maps `not_signed_in` → `notAllowed`.
- **D10. Script details.**
  - "Tutor 2 → `not_found`" is tested with the admin without two-step, plus the student. The
    seed has no second active tutor, and adding one would change the seed for everyone. pgTAP
    does cover a real second tutor.
  - The script works on its own temporary file hand-in, which it creates and then deletes
    through the function. The seeded one stays as seeded.
  - It also checks that supabase-js hands the body's `statusCode` (`"415"`) to the web
    service, which 03 §2.6's mapping relies on.
  - The parallel run let **6 of 6** uploads past the soft cap; the register cap held at 5. This
    is the known limit (03 §6).
- **D11. No new family read.** The student's and parent's file lists come inside the existing
  `student_assignment` / `parent_child_assignment` JSON, which already goes through
  `getFamilyClient`. So `FAMILY_READS` is unchanged. The new writes (upload, register, remove)
  use `getSupabase()`, as `saveMyAnswer` does.
- **D12. Brief gap after Hand in.** For the moment between "Handed in!" and the page reloading,
  the form is still on screen (`SolveForm` behaves the same). A file added then is refused by
  the database (`already_submitted`).

## 5. Release steps for Saurabh

Unchanged from 04 §6.2, after Q3 (B3: Supabase Pro) = yes and Q7 (B17) wording. B17 now also
covers the 03 §2.8 Privacy sentence, which is in `PRIVACY` as a draft. At release, check the
migration timestamp again (D1, 04 §2 rule 3). The hosted phone check (camera and library
offered, a real iPhone photo) is release step 5.

## 6. Not verified

1. **Real phone photos**, a phone's picker offering the camera, and iPhone HEIC on Safari. The
   sizes above come from synthetic photos, and HEIC was tested only in Chrome, where it's
   refused.
2. **Anything hosted**: the migration, the bucket, the storage policies on hosted storage-api
   (the local one is v1.80.2) and the deployed function.
3. **The edge function under Deno's type checker.** Deno isn't installed. The local runtime ran
   it, which strips types without checking them.
4. **Browsers other than Chrome/Chromium**: no Safari or Firefox.
5. **Large-batch removal against real Storage.** More than 100 objects was checked only in the
   unit tests; real assignments have at most a few dozen.
6. **MIME spoofing, virus scanning, the soft cap**: these are for Security in T2.14 (01 deferred
   list, 04 §6.2 risk 5).

## 7. Local state left for the Tester

- **Database:** reset to the seed by `pnpm db:reset`, with the local post "Term 4 classes start
  on Monday" added back (the reset removes it).
- **Seed work:** the seeded file hand-in "Worked solutions: fractions (upload)" has no files.
- **Bucket:** empty.
- **Cron:** `email-worker-kick` and `daily-history-trim` are both active.
- **Stack:** I restarted it once (`supabase stop && supabase start`, data kept) so the edge
  runtime served the new function with `verify_jwt`.
- **Dev server:** stopped.
- **Test files** (in the scratchpad `files/` folder, not the repo): the synthetic photos,
  `IMG_4021.heic` and `worksheet.pdf`.

## 8. Round 1 review fixes (review-5-item-2.md, 06-security-item-2.md, Tester)

| # | Finding | Fix | Proof |
|---|---|---|---|
| R1-1 [blocking] | A transparent PNG turned black as JPEG | `prepareWorkPhoto` fills the canvas with `WORK_FILE_LIMITS.imageBackground` (`#ffffff`) before `drawImage` | `photo.test.ts`: the fill runs before the draw, over the full 2000 × 1500. Chrome: a transparent 800 × 600 PNG with a black square is stored with a white corner `[255,255,255]` and a black middle `[0,0,0]` |
| R1-2 | Download and remove failures said "…already handed in, or it has 5 files" | `uploadErrorKey` (uploads only: 413 / 415 / other → `fileNotAllowed`). `fileAccessErrorKey` for signing and removal: 404 → `notFound`, other → `notAllowed` | New `assignment-files.service.test.ts` (12) |
| R1-3 | The delete warning didn't mention files | `MARKING_PAGE.confirmDeleteText` now says the attachments and every handed-in file go too | Chrome: the dialog shows it |
| R1-4 | Hand in was enabled during an upload | `FilesCard` reports `onBusyChange`; `FileHandInForm` disables Hand in while uploading | `FilesCard.test` (+1), new `FileHandInForm.test.tsx` (2). Chrome, with the upload slowed down: disabled, then enabled again |
| R1-5 | The function listed objects before deleting | Delete first. Only after it succeeds, list the folder and remove with the service key. ADR-0003 decision 6 amended | Script: student and aal1 admin → `not_found`, nothing removed; tutor delete removes every object, orphans included |
| R1-6 (Tester) | A student removed from the class could still remove in-progress files | `student_remove_file` and `can_remove_assignment_object` check `assignment_visible_to`, as uploads already did. Confirmed first: the new pgTAP cases failed before the fix | pgTAP (+4): removed student → `not_found` on the RPC, Storage delete affects 0 rows, upload refused, file still stored |
| R1-7 (Tester) | A 0-byte file said "This file is too large." | `check_work_file` raises `file_empty`, which maps to `fileEmpty` with `WORK_FILES.errors.empty`. The browser refuses an empty file before upload, photos included | pgTAP (+1); `work-files.test` (+1); `auth-errors.test` (+1) |
| S1a | Names with controls, bidi characters or slashes | `register_assignment_file` refuses C0/C1 (U+0001–001F, U+007F–009F), U+200E–200F, U+202A–202E, U+2066–2069, `/` and `\` with `invalid_input`. Browser: `hasUnsafeNameCharacter` (ranges in `WORK_FILE_LIMITS.unsafeNameRanges`, must match) with `WORK_FILES.errors.unsafeName` | pgTAP (+6: RLO, LRI, U+0085, tab, `/`, `\`); `work-files.test` (+3, accented and Cyrillic names pass). Chrome: `answers‮fdp.pdf` is refused before upload |
| S1b | The download name could carry any extension | `getFileDownloadUrl(path, name, mimeType)` downloads as base name + `fileExtension(mimeType)`; `FilesCard` passes `mimeType` | `downloadName` unit tests; service test. Chrome: `answers.exe` holding a PDF downloads as `answers.pdf` |
| S3 | Privacy wording | Security's text, without "cleared out periodically" (no sweep yet). Still a B17 draft | `privacy.test.tsx` checks the four sentences and that "cleared out" is absent |
| S5 | The leftover log said too little, and the error was swallowed | `removeObjects` returns `lastFailure` (`name`, `statusCode`). The function logs the count, `assignmentId`, name and code, never paths | Script unit check |
| S6 | Uploads were cached for an hour | `cacheControl: '0'` on every upload | Script: a supabase-js upload with `'0'` is stored as `max-age=0` (a default upload stores `max-age=3600`); the signed download has no `max-age=3600`. **Locally the signed route sends no `Cache-Control` header at all**, either way, so the hosted header stays a release check |
| S4, S6 runbook | Release boxes | `release-2/go-live.md` **§7b** (new, item 2): release order (migration + `assignment-files` before the web app), spend cap on, hosted signed-download header check, weekly Storage usage | Docs |

**Deviations this round:**
- The go-live boxes are in a new **§7b** next to §7a, not inside it. §7a is headed for item 3, and its release preconditions differ.
- 03 §2.5 still shows the old "list, then delete" order. ADR-0003 carries the change.
- The script's HTML-name case is now `<img src=x onerror=alert(1)>Working.pdf`, because `<b>…</b>` contains a `/`, which names now refuse.
- To be sure the local runtime was serving the reordered function, I restarted only the edge runtime container (`docker restart supabase_edge_runtime_aj_classes`).

**Not done:** none of the requested items. **Not verified:**
- A hosted signed download's `Cache-Control` (now a §7b box).
- The S6 header behaviour on any storage-api other than the local v1.80.2.

**Commits:**
1. `1a62f44` R1-1
2. `7ff4736` R1-2, S1b, S6
3. `a8add27` R1-3
4. `7a90c98` R1-4
5. `58267fd` R1-5, S5
6. `54e65d1` S1a
7. `f4519b4` S6 test
8. `2dcb3e1` S3
9. `80392eb` go-live §7b
10. `b005750` R1-6
11. `e178b17` R1-7
12. This section (docs commit)

**Checks:** after `pnpm db:reset`, with the local post re-added and the local exports, the full check exits 0.

| Step | Result |
|---|---|
| `test` | 55 files, 468 tests |
| Production build | Pass; no hosted ref in the built JS |
| Bundle check | `done` |
| `db:test` | 14 files, 612 tests, PASS |
| `test:functions` | 203 `ok`, 0 failed: account-admin 49, leads 30, notifications 90, assignment-files 34 |
| E2E | 9/9, 0 `e2e-%` rows left |

The browser checks this round were scripted in Chrome (`pw/r1.mjs` in the scratchpad) on a temporary assignment, which was then removed.

**Local state:**
- Database: seed plus the local post.
- `assignment-files` bucket: empty.
- Cron: both jobs active.
- Dev server: stopped.

## 9. Round 2 review fixes (review-5-item-2.md "Round 2", APPROVED, plus the review 6a online-work gap)

| # | Finding | Fix | Proof |
|---|---|---|---|
| R2-1 | A failed list after a successful delete gave a 500 with no `assignmentId` in the log | The clean-up after the delete moved into `remove.ts` `cleanUpAfterDelete`, which catches a failed list. It logs `'assignment-files: objects left'`, -1, the `assignmentId` and the error's `name` and `statusCode` (falling back to the database `code`), never paths. It returns `succeed({ removedObjects: 0, leftoverObjects: -1 })`. `-1` is `LEFTOVER_UNKNOWN`, documented in 03 §2.5's status table | Script unit (+3): failed list, log fields with no path in them, clean removal logs nothing. **End to end (+3):** the script revokes `EXECUTE` on `assignment_storage_objects` from `service_role` (restored in `finally`, then checked `t`): 200 `ok`, `{0, -1}`, row deleted, object left for the sweep. Edge log: `objects left -1 <id> unknown 42501`; `unknown` because the RPC error has no `name` |
| R2-2 | 03 §2.5 steps | Delete is now step 2, the list step 3 (its failure behaviour is in the note), and the S5 log line is step 4. There's a "Revised" note | Docs |
| R2-3 | The ADR-0003 amendment gave the wrong reason | Decision 6's amendment now gives the real gains (the service key is used only after the caller's delete succeeds; no upload can land after the list because uploads need the deleted row) and the downside (a failed list leaves objects for the sweep, logged with -1) | Docs |
| R2-4 | Hand in was enabled during a removal | `FilesCard` reports busy as "upload running **or** removal running", through an effect on that value. The removal stays busy until the object itself is removed | `FileHandInForm.test` (+1): disabled until the removal finishes |
| R2-5 (6a) | Hand in on online work during an upload | New `OnlineWorkForm` (in `FileHandInForm.tsx`) puts `MyFilesCard` and `SolveForm` together; `SolveForm` takes `filesBusy`. `student-assignment.tsx` uses it | `FileHandInForm.test` (+1). Mutation: dropping `filesBusy={filesBusy}` fails it |
| R2-6 | `downloadName` cut "Chapter 3.2 notes" to "Chapter 3" | It replaces only a trailing 1–5 letter or digit extension (not a leading dot), and otherwise appends one | `work-files.test` (+1, 5 names). `report.2026` counts as an extension, by the rule |

**Mistake this round, and how it was handled.** During round 1 I staged with `git add -A`. That
pulled other people's files into my commits, unedited, with the content they had on disk:
- `1a62f44` added `review-5-item-2.md` and `06-security-item-2.md`;
- `b005750`, `e256333` and `b7b2fbb` included the Tester's in-progress `06-test-plan-item-2.md`.

I didn't rewrite the history, because the Tester reads this branch. From `562b4cb` on, I stage by
file name, and the Tester's current uncommitted changes to the plan are left untouched.

**Commits:**
1. `e256333` R2-1
2. `b7b2fbb` R2-2, R2-3
3. `562b4cb` R2-4, R2-5
4. `2613ec1` R2-6
5. This section (docs commit)

**Checks.** No SQL changed, so there was no reset; the database is still in round 1's reset seed
state, with the local post. Full check, with the local exports → exit 0.

| Step | Result |
|---|---|
| `test` | 55 files, 471 tests |
| Production build | Pass; no hosted ref in the built JS |
| Bundle check | `done` |
| `db:test` | 14 files, 612 tests, PASS |
| `test:functions` | 209 `ok`, 0 failed: account-admin 49, leads 30, notifications 90, assignment-files 40 |
| E2E | 9/9, 0 `e2e-%` rows left |

**Local state:**
- Bucket: empty.
- No `test-files%` assignments left.
- `service_role` still has `EXECUTE` on `assignment_storage_objects`.
- Cron: both jobs active.
- Dev server: stopped.

## 10. Round 3 (gate bugs)

Gate round 1 scored 120/122 (TSR-item-2). These are the three bugs it raised.

| Bug | Fix | Proof |
|---|---|---|
| BUG-11 (major, E-42): a `.docx` or `.pdf` with an empty browser type was refused by Storage | `assignment-files.service.ts` `typedBody()`: when the blob's own type differs from the prepared type, it is re-wrapped as `new Blob([blob], { type })` before `upload`. storage-js 2.117.2 sends a Blob as form data and ignores `contentType`. Blobs that already carry their type (photos, most files) are sent as they are | Unit (+3): for a typeless `.docx` and `.pdf`, the body passed to `upload` has `.type` equal to the prepared type, with the same size and bytes; a typed blob is passed through unchanged. Chrome, picked through `DataTransfer` with `File.type === ''` checked before `change`: both upload and register. The register would have refused an empty or unlisted type, so Storage recorded the right one |
| BUG-10 (minor, E-49): non-ASCII names downloaded percent-escaped | `getFileDownloadUrl` signs **without** storage-js's `download` option (2.117.2 encodes it twice: `URLSearchParams`, then `encodeURI` over the whole URL; confirmed in `dist/index.mjs`). It then appends `&download=${encodeURIComponent(downloadName(…))}` to the signed URL itself. No dependency change and no `node_modules` patch | Unit (+1 new, 1 changed): `Aarav’s working – Q1 ✓.pdf` decodes once to exactly that name, with no `%25` in the URL. Chrome: `suggestedFilename()` is `Aarav’s working – Q1 ✓.pdf` |
| BUG-12 (minor): a file removed in the same visit it was uploaded came back as a ghost "name · Uploaded" row | `FilesCard` `confirmRemove`: on a successful removal it also drops this visit's "uploaded" pending entry for that file id (`forgetUploaded`). The student's card and the tutor's Attachments card share `FilesCard` | `FilesCard.test` (+1): upload, list reloaded with the file, remove, list reloaded without it → no row, no "Uploaded", the empty text shows. A mutation that drops the call fails it. Chrome: no ghost row on the student card or the tutor's Attachments card (two files added, one removed) |

**`[ASSUMPTION]`s:**
- The signed URL storage-js returns always has a `?token=…` query, so the name is appended with `&`. That is storage-js's own behaviour, and the unit test uses that URL shape.
- BUG-10 and BUG-11 changed the same two files, so they share one commit. BUG-12 has its own.

**Not verified:**
- The BUG-10 and BUG-11 behaviour on hosted Storage. The local storage-api is v1.80.2; hosted may differ.
- Edge or Safari's handling of the `download` name. Chrome only.

**Commits:**
1. `53a08e7` BUG-11 + BUG-10
2. `a318c40` BUG-12
3. This section (docs commit)

Staged by file name. `TSR-item-2.md`, `bugs/BUG-*.md` and `docs/test-reports/**` are not in any of these commits.

**Checks.** No SQL changed, so there was no reset. Full check, with the local exports → exit 0.

| Step | Result |
|---|---|
| `test` | 55 files, 476 tests |
| Production build | Pass; 0 hosted refs in the built JS |
| Bundle check | `done` |
| `db:test` | 14 files, 612 tests, PASS |
| `test:functions` | 209 `ok`, 0 failed: account-admin 49, leads 30, notifications 90, assignment-files 40 |
| E2E | 9/9, 0 `e2e-%` rows left |

The browser checks this round were scripted in Chrome (`pw/r3.mjs` in the scratchpad), on two temporary assignments that were then removed.

**Local state:**
- Database: seed plus the local post.
- Bucket: empty.
- Cron: both jobs active.
- Dev server: stopped.
