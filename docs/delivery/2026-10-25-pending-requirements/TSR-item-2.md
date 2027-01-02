# Test Summary Report — item 2 (Homework file uploads)

- Date: 2026-10-26 · Round 1 · Branch: `feature/homework-file-uploads` @ **`4bb9095`** (plan freeze; app code = **`6aa1715`**). Item 2 is **held**: nothing merged or pushed.
  - Descends from `2cf8598` and from `FIX=2613ec1`: `git merge-base --is-ancestor` exits 0 for both.
  - Fix commits under test:
    - Round 1: `1a62f44`, `7ff4736`, `a8add27`, `7a90c98`, `58267fd`, `54e65d1`, `f4519b4`, `2dcb3e1`, `80392eb`, `b005750`, `e178b17`, `a36e1bb`.
    - Round 2: `e256333`, `b7b2fbb`, `562b4cb`, `2613ec1`; `6aa1715` records them (05 §9).
- Environment: local only.
  - D = dev server `http://localhost:5173` (strict port). P = production build on the `serve` Vercel mirror `http://localhost:4173`. F = `deploy.sh` copy in a scratch sandbox, with fake `supabase` and `curl` under `env -i`.
  - Local Supabase: API `127.0.0.1:55321`, DB `:55322` (`docker exec`), Mailpit `:55324`, local Storage (storage-api v1.80.2). Started from `pnpm db:reset`, with the local post "Term 4 classes start on Monday" put back.
  - Browser: Playwright Chromium, through the E2E repo's `@playwright/test`.
  - Every build and script ran with `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY` taken from `supabase status -o env` (`API_URL`, `PUBLISHABLE_KEY`). No hosted ref is in the built JS.
  - The hosted project `unzjnxctkyahtmrkinyr` was never read or written. `supabase/.env.deploy` was never read. No banned CLI command ran: `deploy.sh` only as the F copy, dry run. No real keys: no Resend key in the shell or edge runtime; the local service key was used only inside helper scripts and never printed (evidence scanned for keys: 0).
- Full check: `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && VITE_APP_ENV=production pnpm build && pnpm db:test && pnpm test:functions` → **PASS**, exit 0.
  - format clean · lint 0 problems · typecheck clean · production build OK · bundle check `done`;
  - `pnpm test` **55 files, 471 tests passed**;
  - `db:test` **14 files, 612 tests, PASS**;
  - `test:functions` **209 ok, 0 failed** (assignment-files 40);
  - E2E **9/9** (`aj_classes-e2e` @ `488dde1`), 0 `e2e-%` rows left.
- Test plan: `06-test-plan-item-2.md`, **frozen at 122 cases** in `4bb9095` (`docs(delivery): freeze the item 2 test plan`, plan file only). Nothing was removed or weakened.
- **Result: 120 / 122 PASS (98.4 %), 2 FAIL, 3 new bugs (BUG-10, BUG-11, BUG-12).** Four of the 120 passes depend on a ruling (R1: E-40, E-41, E-66; R2: E-82). If either ruling goes the other way, the strict count is 116 / 122.
- **Verdict (round 1): CHANGES NEEDED.** 120/122; BUG-10–12 routed to the Developer. See round 2 for the final verdict.

**Changes at freeze** (as listed at the top of the frozen plan):
1. Header: `FIX`, the fix commit list, the changes list (review-6a #16).
2. §0: S1 is no longer a gate item; S4 records the `alreadySubmitted` wording question (#1, #17, ruling a).
3. Known non-bug 15 added: the caller chooses the link lifetime (#13, ruling b).
4. E-05: `FileHandInForm.test.tsx`, `assignment-files.service.test.ts` and the `errors.imageTooLarge` count check (#14, #15, ruling c).
5. E-08: test-file list widened to 13 files, each next to its source (#6).
6. E-13: FA's source is `:2048`; E-22 compares FA's size with E-13's (#11).
7. E-20(g): 196/197 × `a` + `.pdf` on a fresh object U3, removed afterwards; UA untouched (#4).
8. E-33: sizes "1 KB" for the 15 B PDFs, "2 KB" for `essay.docx` (#5).
9. E-38: self-contained (API upload, then Continue, then `reset_work`) (#9).
10. E-47: the browser refuses an empty file with `errors.empty`, 0 Storage POSTs (#12).
11. E-48: `image/svg+xml` moved before the 5-file step; `<p1>` checked and removed straight after the 2 × 10 MB step (#3).
12. E-55, E-59, §4 #1, §5 #1: synthetic photos, PASS or FAIL, never N/A (#1, ruling a).
13. E-62: self-contained, with its own hand-in; records the Remove message for S4 (#10, #17).
14. E-63: Hand in disabled while uploading (`7a90c98`), not clicked; known non-bug 13 reworded to match (#7).
15. E-79, E-80: moved into phase 7 straight after E-71; `reset_work` dropped from E-80 (#2).
16. E-88: pass rule per ruling (b); §5 #3 closed (#13).
17. §6: watch points 1–4 closed by the fix commits; only E-54's remains (#7, #12, #13).
18. E-107 to E-119 added (review-6a table); §3 total 119 and the AC coverage line updated (#8).
19. Freeze (coordinator, round 2): `FIX=2613ec1` and the round 2 commits in the header; E-05's minimum counts raised to 05 §9's (55 / 471, 14 / 612, 209, assignment-files 40).
20. E-110: the online-work leg now **expects** Hand in disabled during an upload (`562b4cb`, R2-5).
21. E-120 (R2-4), E-121 (R2-6), E-122 (R2-1) added; §3 total **122**.

**For Saurabh (S1–S4; none is a gate item).**
- **S1, real photos (optional):** none were supplied (`$SCR/real/` empty). E-55 and E-59 ran on the synthetic 12 MP set `[ASSUMPTION]` and passed. Real photos stay release step 5.
- **S2, screenshots:** 66 captures for E-94 (11 screens × 360/375/1280 × light/dark), plus the photo-card captures, are in `docs/test-reports/2026-10-26-feature-homework-file-uploads/evidence/`. The looks are yours to judge.
- **S3, B17 Privacy wording:** the built page has the new uploaded-work sentences (E-97, E-119). Approval is pending with you.
- **S4, wording:** after hand-in, Remove in a stale tab shows `alreadySubmitted`: "This work has already been submitted, so answers can’t change." (E-62). On a file hand-in it talks about answers, not files. Keep it, or ask for a files wording?

**Deviations and harness notes (read before the results).**
1. **Plan helper fix.** §1's id loop used `${t%%:*}`, which cuts "Worked solutions: fractions (upload)" at its first colon and leaves `$UPLOAD` empty. The run used `${t%:*}`. Every other id was unaffected.
2. **Harness.** `local-test-helpers.mjs` runs `supabase status` in the current folder, so the Node scripts ran from the repo root (as item 3 found). Per-role checks were batched into Node scripts (`lib.mjs`, `b.mjs`, phase scripts `p3a`–`p12`); every call is still made as the real signed-in role.
3. **Order.**
   - E-86 to E-93 ran before E-85/E-117 (independent of each other); XA–XD were restored after E-85.
   - E-112 was missed in sequence and ran after E-106, on a clean state, cleaned afterwards (bucket 0).
   - E-79/E-80 ran straight after E-71, as frozen.
4. **State set-up through the API.** Where a case's steps set up state (extra files, a hand-in or a return before the UI check, for example in E-67 and E-76–E-78), it was done through the API, as the same signed-in role and the same RPCs the page uses. Every behaviour a case measures was driven in the UI.
5. **Test-side errors, re-run (not app faults):**
   - E-32(3): the first insert sent a `position` column the grant doesn't cover; re-run with the app's columns.
   - E-42: the first run mixed file paths and buffers in one `setInputFiles`.
   - E-63 / E-110(1): the wait matched the first file's "Uploaded" label; re-run waiting on the new file's own row.
   - E-120: Playwright's `click()` returned only after the held DELETE finished, so the button was sampled too late; re-measured from inside the page.
   - E-102: a draft with a question has two Delete buttons.
   - E-85: tutors can't remove students (admin-only control), so admin applied XR.
6. **Checker slips (the app's value was right):**
   - E-28: `18` vs the numeric `18.0`;
   - E-31, E-32: Postgres prints booleans as `true` in text concatenation;
   - E-111: the ADR regex wanted "after the delete" where the text says "after a successful delete";
   - E-115: the grep missed a multi-line `console.error` call.
7. **E-38 expectation corrected.** "x of y answered" shows only for online work in progress. That's the same rule on `develop` (`student-home.tsx:148`), so the plan's expectation on not-started work was wrong. E-102 checked the chip after an answer: "1 of 5 answered".
8. **Vercel Analytics stand-in on P** (E-95), as items 1 and 3: `/_vercel/insights/*` answered with an empty 200 script, because that path exists only on Vercel.
9. **Audit rows kept.** The admin activity log keeps the real records of this run's actions: two consents recorded (Isla, Leo), and `student@` deactivated then reactivated. The 7 rows tied to the deleted XA–XD accounts were removed with them.

## Round 1 — results

### Phase 0 — safety guards (stop the run if any fails)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-01 | §0.3, safety | Local only | Build env, E2E env and shell point at the local stack only | URL http://127.0.0.1:55321; key matches; E2E .env all local; supabase.co 0; no secret names in shell; project-ref file 20 B (CLI linked; no banned command run) | PASS |
| E-02 | §0.3 | Local config, snapshot | Mailpit only; item 2 starts empty; snapshot | EMAIL_TRANSPORT mailpit, SITE_URL localhost; RESEND unset; objects 0, files 0, results on UPLOAD/FRACQ/TABLES 0, due +5; snapshot saved (profiles 6, guardians 2, enrolments 7, assignments 9, results 5, answers 6, posts 1, outbox 2); cron t/t | PASS |
| E-03 | §0.3 | Secrets file | `.env.deploy` untouched and ignored; banned commands absent | .env.deploy ignored (0); never opened | PASS |
| E-04 | 04 §2 r1–3 | Held branch | Branch is held; migration sorts last | branch feature/homework-file-uploads; not in develop; 0 remote branches; migration last; descends from 2cf8598 and 2613ec1; HEAD 4bb9095 | PASS |

### Phase 1 — repo checks

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-05 | 2.16, DoD | Full check | Repo full check | exit 0; format clean; lint 0 problems; typecheck clean; prod build OK; pnpm test 55 files / 471 tests (the 7 named files run: 67 tests); db:test 14 files / 612 tests PASS (assignment_files + email_outbox listed); test:functions 209 ok, 0 NOT OK, assignment-files 40; errors.imageTooLarge count 2 | PASS |
| E-06 | 2.4, 2.11, 2.14 | Script | Storage script on its own, and it leaves nothing | 40 ok, exit 0; "(parallel: 6 of 6 uploads got past the soft cap)"; objects 0; test-files assignments 0; UPLOAD result empty | PASS |
| E-07 | 2.16 | Bundle | Public pages load no MUI or supabase-js | bundle check prints "done"; SB=dist-DvjAMUvs.js MUI=portal-BdigYL0p.js; hosted ref in built JS 0 | PASS |
| E-08 | 2.16 | Wording, tests | No TODO/`[TBC` shipped; text from constants; tests co-located | [TBC 0; +TODO 0; all 13 test files present next to their sources (no extras beyond assignments.test.ts and auth-errors.test.ts, which are in 03's 8) | PASS |
| E-09 | §0.1 | Scope guard | Only the intended config changed | templates/vercel.json/serve.railway.json unchanged; config.toml only the assignment-files block; deploy.sh only FUNCTIONS line | PASS |
| E-10 | §0.1 | `deploy.sh` (fakes) | Dry run deploys the new function and nothing else changes | bash -n 0; sandbox .env.deploy absent; fakes resolve; dry run exit 0; step 5/6 "account-admin leads notifications assignment-files"; secret matches 0; calls.log absent; sandbox removed | PASS |
| E-11 | 2.11, 2.7 | DB objects | Bucket private, policies and grants as designed | bucket f\|10485760\|5; 3 policies DELETE/INSERT/SELECT {authenticated}, no UPDATE, no anon; anon execute false on all 6; authenticated true except assignment_storage_objects false; table insert f, anon select f | PASS |

### Phase 2 — fixture accounts (D running)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-12 | 2.11 | Fixtures | Apply XA–XD through the real invite flows | isla student active t; islap parent active t (guardian of Isla); tutor2 tutor active t; leo student invited t; Leo's invited session token saved (from /portal/join after Continue, join never finished); 0 console errors on each join and the admin pages | PASS |

### Phase 3 — API permission matrix (AC-2.7, AC-2.8, AC-2.11)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-13 | 2.1, 2.3 | Fixture XS | Build the in-progress state through the app's own two steps (upload, then register) | A1/D1/E1 attachments and FA/FI files registered (ids = path uuids), UA unregistered; Aarav and Isla in_progress:-:-; objects 6, rows 5; FA size 2048 | PASS |
| E-14 | 2.7, 2.11 | Read: table | `assignment_files` rows per actor (IP) | table rows: TUT A1,D1; AD2 A1,D1,E1; AD1 E1; TU2/STU/ISL/PAR/IPA/INV []; anon 401/[]; no student row for anyone | PASS |
| E-15 | 2.7, 2.10, 2.11 | Read: family views | View JSON per family actor (IP) | STU a=[A1] f=[FA] u=1; ISL a=[A1] f=[FI] u=0; RATIO/PERS for STU/ISL no data (HTTP 500 P0002 — pre-existing R3b behaviour, see observations); PAR Aarav a=[A1] f=[] u=0; PAR Noah PERS a=[E1]; PAR RATIO 403; IPA Isla a=[A1] f=[] u=0; IPA Aarav 403 42501; INV 403 not_student | PASS |
| E-16 | 2.7, 2.11 | Read: Storage | `list`, `get`, `sign` per actor per object (IP) | every M-R cell (6 objects × 10 actors): Y → get 200 + sign 200 life 60; N → get 400 + sign 400; lists: only STU sees Aarav's 2 objects; attachments listed to the 6 A1 readers only | PASS |
| E-17 | 2.11 | No public URL | Nothing is public | public URL 400 for all 6; anon get/sign refused | PASS |
| E-18 | 2.3, 2.11 | Write matrix | Uploads per M-W (IP) | M-W exactly: own folder STU/ISL 200; Aarav folder STU only; UPLOAD/attachments TUT/AD2; PERS/attachments AD2/AD1; FRACP paper and RATIO draft nobody; all others 400/"403" (anon 400/403); each 200 cleaned (1 removed); objects 6 | PASS |
| E-19 | 2.3, 2.11 | Path rules | Odd paths refused (as STU) | 8 odd paths all refused; objects 6 | PASS |
| E-20 | 2.3, 2.4, 2.11 | Register rules | The register RPC refuses what it should | (a) invalid_input (b) file_missing (c) invalid_input (d) invalid_input (e) invalid_input (f) error, rows unchanged (g) "", "   ", 201 chars invalid_input; 200 chars OK; U3 removed (RPC + del 1); UA untouched (h) PAR not_student; TU2 not_found; AD1 not_found; anon 401 (i) INV not_student | PASS |
| E-21 | 2.7, 2.11 | Remove rules | Only the owner removes, and only through the RPC (IP) | (a)(b)(c) not_found; (d) Storage deletes of FA (STU), UA (TUT), A1 (TUT) remove 0; objects 6, rows 5 | PASS |
| E-22 | 2.7 | Replace, move, copy | No overwrite (IP) | upsert/PUT/move FA refused; copy FI refused; TUT PUT/move A1 refused; FA size 2048 = E-13; copy of own FA while in progress → 200 (recorded, allowed per §5 #6), cleaned | PASS |
| E-23 | 2.11 | Deactivated | A deactivated account sees and does nothing (XU) | token saved; deactivated in admin UI (0 console errors); with the old token: view 403 not_student, FA/A1 get+sign 400, upload "403", register/remove/submit 403 not_student; objects 6, rows 5, in_progress; reactivated in UI, student@ signs in to /portal/student, sees FA again | PASS |
| E-24 | 2.11 | Invited | A still-invited account sees nothing (XD) | INV: student_assignment(s) 403 not_student; list []; A1/FA get+sign 400; upload "403"; register not_student; objects 6 | PASS |
| E-25 | 2.1, 2.11 | Draft attachments | Families see attachments only once published (XT) | draft: STU/ISL/PAR/IPA nothing; published: all four see T1, life 60; unpublished: hidden; deleted via function {removedObjects:1, leftoverObjects:0}; objects 6 | PASS |
| E-26 | 2.6, 2.7 | Submitted read matrix | Apply XS2: Aarav submits; read again | submit → "submitted"; result submitted:-:- (no auto-return); outbox 0; reads match M-R SUB (FA: STU/PAR/TUT/AD2 Y, others N; UA STU only; PAR view u=0; IPA 403) | PASS |
| E-27 | 2.6, 2.7 | Locks after hand-in | Nobody adds, removes or replaces | STU upload "403"; register UA already_submitted; remove FA already_submitted; del UA 0; upsert/PUT/move/copy refused; TUT/AD2 put/del/move refused; FA+UA still stored; ISL adds+removes own file | PASS |
| E-28 | 2.7, 2.9 | Returned | Apply XS3: tutor returns with a mark; read and lock again | returned via tutor PATCH: returned, mark 18.0 (numeric column), marked_by tutor; reads as SUB; every lock still holds; outbox rows deleted; cron t. (The checker's one FAIL line compared "18" with "18.0": a checker formatting slip, not an app fault) | PASS |
| E-29 | 2.8 | Staff close-out refused | Staff can't set Submitted/Marked on a file hand-in; drafts stay hidden | TUT and AD2 → submitted/marked/returned on Isla's in-progress result: invalid_status ×6; Isla in_progress; FI hidden from TUT/AD2/IPA | PASS |
| E-30 | — | Restore XS | Clean the matrix state | reset_work UPLOAD objects=0 rows=0; D1 and E1 removed (RPC 200 + del 1 each); bucket 0; files 0 | PASS |

### Phase 4 — tutor attachments and the file hand-in type (D)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-31 | 2.2 | Create file hand-in | Tutor creates a File hand-in draft (XT `e2e-item2-T2`) | dialog: switch label, hint and max-mark hint exact; 0 and 1001 refused inline ("Marks must be a whole number from 1 to 1000."); "abc" can't be typed (number field, stays empty); 20 saves; detail: draftNoteFileHandin, no Questions editor, staff empty text; DB is_file_handin true, max 20, draft; 0 console errors. (Checker line compared 't' with Postgres's 'true' text: checker slip) | PASS |
| E-32 | 2.2 | Type lock | Switch rules in the UI and the API | (1) draft switch off → false, on → true (UI); (2) RATIO (draft with questions): no switch; (3) API flag on RATIO → file_handin_has_questions; question on a file hand-in with the app's own columns → 400 file_handin_has_no_questions (first attempt sent a `position` column the grant doesn't allow: 42501, test error, retried); RATIO unchanged f\|2; (4) published: switch disabled + "The type can’t change after publishing."; API flag change → assignment_published; still t; 0 console errors | PASS |
| E-33 | 2.1, 2.12 | Attach and remove | Tutor attaches to the draft T2 | rows: worksheet.pdf 1 KB, essay.docx 2 KB, HTML name literal 1 KB, Download + Remove each; 0 img[src=x], 0 dialogs; Remove dialog "Remove this file?" + '"essay.docx" will be removed. This can’t be undone.'; Cancel keeps (rows 3); confirm removes (rows 2, objects 2); 5 attachments; 6th "You can add up to 5 files." with 0 Storage POSTs; 0 console errors | PASS |
| E-34 | 2.1, 2.2 | Publish | Publishing a file hand-in; attachments stay editable | publish text exact; published; remove + add on published work; 0 console errors | PASS |
| E-35 | 2.1 | Attachments on paper and online | Every kind takes attachments; families download them | tutor attached worksheet.pdf to FRACP (paper) and FRACQ (online); student and parent downloaded on both: suggestedFilename worksheet.pdf, bytes equal, page URL unchanged; no Remove; no file input on paper/parent pages; removed again (rows/objects 0); 0 console errors on all 4 legs + tutor | PASS |
| E-36 | 2.13 | Empty states | "No files attached" for families | student and parent: FRACP, WORD, PATT each show Attachments "No files attached" (no staff hint); 0 console errors (6 legs) | PASS |
| E-37 | 2.1, 2.11 | Admin and other tutor in the UI | Admin manages any class; tutor2 sees nothing | admin (aal2) added and removed an attachment on T2 (after removing one: T2 was at 5); tutor2: no T2 data, no Attachments card, T2 not in list; 0 console errors (admin, tutor2) | PASS |
| E-38 | 2.2, 2.3 | Student home | Kind-based chip and action | T2 and UPLOAD: "Upload your work" + Start; after an API file UPLOAD: Continue; paper: "On paper: hand it in to your tutor" + Open; online FRACQ (not started): Start and no "x of y answered" chip — the chip shows only for in-progress online work, same rule on develop (student-home.tsx:148 vs :149), so the plan's expectation was wrong; chip re-checked in E-102 after an answer is saved. T2 deleted in the UI → function 200 {removedObjects 4, leftover 0}; 0 console errors | PASS |

### Phase 5 — student uploads and file checks (D, clean start before each case)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-39 | 2.3 | Upload states | First file on `$UPLOAD` | "Your files" + "No files yet."; Attachments card; limits hint exact; states Uploading… → Uploaded; row Download + Remove, "1 KB"; exactly 1 Storage POST + 1 student_register_file; DB in_progress; 0 console errors | PASS |
| E-40 | 2.3 | Try again | Upload failure, then Try again | forced abort: row "worksheet.pdf / Try again / We couldn't reach the server. Check your connection and try again."; nothing stored; Try again → rows 1, objects 1. Console: 1 line, Chromium's own "Failed to load resource: net::ERR_FAILED" for the request the test aborted; the app logged nothing | PASS (ruling) |
| E-41 | 2.3 | Register failure | The upload works, the register fails | forced 500 on register: error + Try again; the service removed the uploaded object (objects 0, rows 0); no unfinished row; Try again → rows 1, objects 1. Console: 1 line, Chromium's "Failed to load resource … 500" for the forced response | PASS (ruling) |
| E-42 | 2.4 | Allowed types | Every allowed type is accepted | → BUG-11. PDF, DOCX (typed), JPEG, PNG→scan.jpg, WebP (page-made, really image/webp)→photo.jpg all stored as expected. A .docx with an EMPTY type (input.files[0].type === '' confirmed) passes the browser check, is POSTed and refused by Storage (400, type), row "This type of file can’t be added…"; same for an empty-type .pdf | **FAIL** |
| E-43 | 2.4, 2.15 | Refused types | Wrong types refused before upload, each with its message | .txt/.html/.svg/.gif/.doc/.exe/.zip → type message; .heic and .HEIC (empty type) → heicUnsupported text exact; broken.jpg → photoUnreadable; 0 Storage POSTs; objects 0; no result row; 0 console errors | PASS |
| E-44 | 2.4 | Document size | 10 MB limit, on both sides of it | 10 MB+1 B PDF and 11 MB DOCX → "This file is over 10 MB.", 0 POSTs; exactly 10 MB uploaded, stored 10485760; 0 console errors | PASS |
| E-45 | 2.4 | 6th file | Count limit, with and without unfinished uploads | 7 at once: 5 uploaded strictly one after another (timed), 6th and 7th "You can add up to 5 files.", rows 5, 5 POSTs; with 1 unfinished upload: 4 upload, 5th refused; 0 console errors | PASS |
| E-46 | 2.4 | Total | 20 MB per student per assignment | 9.5+9.5 MB then 1.5 MB → "Files can add up to 20 MB in total.", 0 POSTs, rows 2; 10+10 MB both accepted, sum 20971520; 0 console errors | PASS |
| E-47 | 2.4 | Empty file | A 0-byte file | empty.pdf → "This file is empty. Check it opens, then add it again.", 0 POSTs, nothing stored; 0 console errors | PASS |
| E-48 | 2.4 | Server refusals | The same files refused through the API (browser bypassed) | (1) text/html "415" (2) image/svg+xml "415" (3) 11 MB "413" (4) 2 MB+1 image: upload 200, register file_too_large (5) exactly 2 MB image registers (6) 2 MB + 10 MB OK, + 10 MB files_too_large (7) <p1> listed in unfinishedUploads, STU del → 1 removed (8) 5 registered, 6th upload "403", rows 5 | PASS |
| E-49 | 2.12 | Names | HTML, long and non-ASCII names | → BUG-10. HTML name literal on student, tutor and parent pages and in the Remove dialog (0 dialogs, 0 img[src=x]); 250-char name stored as 200 chars ending .pdf; 360 px overflow 0; 0 console errors on all legs. But "Aarav’s working – Q1 ✓.pdf" downloads as "Aarav%E2%80%99s working %E2%80%93 Q1 %E2%9C%93.pdf" | **FAIL** |
| E-50 | 2.3, 2.7 | Unfinished upload | A stuck upload shows with Remove, for the student only | student: "Unfinished upload" / "Upload didn’t finish", Remove only (no Download); confirm names "Unfinished upload"; removed (objects 0); parent and tutor show no such row; 0 console errors (3 legs) | PASS |
| E-51 | 2.3 | Paper homework | No upload control on paper | paper FRACP: 0 file inputs, no Add files, Attachments card, paper note; 0 console errors | PASS |
| E-52 | 2.3, 2.6 | Online work with files | Files are optional and lock with the answers | FRACQ: "Your files" above the questions; file + answers + Hand in → submitted; after reload files read-only (0 Remove, 0 inputs, Download present); tutor sees it under "Files handed in"; 0 console errors (student, tutor); FRACQ reset | PASS |
| E-53 | 2.3, 2.6 | Online auto-return with a file | All-multiple-choice work with a file | TABLES with a file: auto-returned, marked_by empty; outbox 0; files read-only; tutor and parent see the file; 0 console errors (3 legs); TABLES reset | PASS |
| E-54 | 2.15 | Picker | `accept`, no `capture`, keyboard | accept exact; no capture; multiple; "Add files" is LABEL tabindex=0 role=button, reachable with Tab; Enter and Space both open the file chooser; accessible names "Download worksheet.pdf" / "Remove worksheet.pdf"; 0 console errors. §6 watch point 5 closed: works | PASS |

### Phase 6 — photos (AC-2.5), `[ASSUMPTION]` synthetic 12 MP photos

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-55 | 2.5 | Stored size | Three 12 MP photos are stored at ≤ 2 MB | [ASSUMPTION] synthetic: photo-1 4,935,218 → 478,171 B 2000×1500; photo-2 5,451,223 → 550,866 B 2000×1500; photo-3 4,933,818 → 482,624 B 1500×2000; all image/jpeg named .jpg, no Exif; 3-photo total 1,511,661 B (≈1.4 MB, below AC-2.5's 3–6 MB estimate for real photos); 0 console errors | PASS |
| E-56 | 2.5, 2.4 | Location data | EXIF and GPS are stripped | original photo-1: Exif present, GPS IFD pointer present; stored photo-1: no Exif, no APP1 segment | PASS |
| E-57 | 2.5 | Rotation | A photo taken upright stays upright | photo-rotated (4000×3000 pixels, EXIF Orientation 6) stored 1500×2000 (upright); 474,069 B | PASS |
| E-58 | 2.4, 2.5 | Other images | Small, PNG, WebP and worst case | small 1200×900 (not enlarged) 309,954 B; scan.png → scan.jpg 2000×1500 133,908 B; WebP (page-made) → photo.jpg 2000×1500 91,515 B; noise-4000 1,362,828 B; noise-2000 1,740,432 B; all image/jpeg, no Exif, ≤ 2 MB | PASS |
| E-59 | 2.5 | Three sample photos `[ASSUMPTION] synthetic` | AC-2.5's "three sample photos", on the synthetic set (ruling a) | [ASSUMPTION] synthetic (no $SCR/real files supplied): photo-1, photo-2, photo-rotated each ≤ 2097152 B, Exif 0, upright (photo-rotated 1500×2000) | PASS |

### Phase 7 — hand-in, marking, parent view (D; `$UPLOAD`, clean start at E-60)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-60 | 2.6 | Needs a file | Hand in needs at least 1 file | Hand in disabled with 0 files; "Add at least one file before you hand it in."; API student_submit → no_files; no result row created; 0 console errors | PASS |
| E-61 | 2.6 | Confirm and hand in | Hand in asks first, then locks; never auto-returns | dialog "Hand in your work?" + "You’re handing in 2 files. You can’t add or remove files after this."; Cancel → in_progress; confirm → "Handed in! Your tutor will mark it soon."; submitted:-:-, submitted_at set; outbox 0; after a worker run (claimed 0) still submitted (never auto-returns); read-only (0 Remove, 0 inputs, 2 Download, download works); home lists it under "Waiting for marking" with "Handed in <date>"; 0 console errors | PASS |
| E-62 | 2.6, 2.7 | Stale tab | A second tab can't change handed-in work (self-contained, one script) | stale tab B after tab A's hand-in: Add → "This file can’t be added here. The work may already be handed in, or it has 5 files.", 0 new rows/objects (2/2); Remove → "This work has already been submitted, so answers can’t change." (S4), file stays; 0 uncaught pageerror (console: 2 × "Failed to load resource … 400" for the two refused requests — ruling R1) | PASS |
| E-63 | 2.6 | Hand in during an upload | Hand in is held back while a file uploads (`7a90c98`) | Hand in disabled while "Uploading…" (4 s throttle), enabled after; objects 2 = rows 2; unregistered 0; 0 console errors. (First run's FAIL was the test waiting on the first file's "Uploaded" label; rerun waits on the new file's own Download button) | PASS |
| E-64 | 2.6 | Double click | Confirming twice sends one hand-in | double-click on confirm: student_submit 200 (UI ignored the second); no error shown; submitted; 0 console errors | PASS |
| E-65 | 2.6 | Late | Late hand-in is labelled (XL) | XL (due yesterday): "Late" on the tutor list row, tutor submission page, student page and parent page; 0 console errors (3 roles); XL restored (+5) | PASS |
| E-66 | 2.3 | Unpublish | Unpublish blocked once a student has started | with Aarav in progress: Back to draft refused with "Students have already started this assignment, so it can’t go back to draft or move class."; still published; T3 (no work): unpublish → draft, re-publish → published; T3 deleted via function. Console: 1 × "Failed to load resource … 400" for the refused unpublish (pre-existing R3b flow), no app error | PASS (ruling) |
| E-67 | 2.9 | Submissions list | "Files" column | Files column: Aarav 3 (handed in), Isla blank (in progress), Leo blank; progress "Returned x of y"; 0 console errors | PASS |
| E-68 | 2.9 | Submission page | Files with Download; mark field | "Files handed in" 3 rows, Download only (0 Remove, 0 inputs); each download correct (2048 B); URL unchanged; no /object/sign/ in the DOM; "Mark (out of 20)" + "Optional. Leave it empty to return the work with feedback only."; 0 console errors | PASS |
| E-69 | 2.2, 2.9 | Mark validation | Mark limits | 21, -1, 20.5 refused inline ("Enter a mark from 0 to 20."), not saved; "abc" can't be typed; 0 saved; 18.5 saved; API mark 21 → mark_too_high; 0 console errors | PASS |
| E-70 | 2.9 | Save without return | A saved mark isn't shown before Return | student and parent: waiting wording, no mark shown; view JSON mark null; 0 console errors | PASS |
| E-71 | 2.9, 2.10 | Return with a mark | Return a file hand-in | mark 18 + "Clear working" → Return confirm → "Returned. The student and their parents can see the marks now."; DB returned 18, marked_by tutor; student and parent: 18 / 20, "Clear working", 3 files read-only; 0 console errors (3 roles) | PASS |
| E-79 | 3.1 × 2.9 | Email on return | A returned file hand-in emails the student and parent | (run straight after E-71, cron off) outbox parent+student pending (hand-in queued nothing); worker 200 claimed 2 sent 2; Mailpit student 1, parent 1, tutor 0; subjects exact; no mark / feedback in either email; signed-out links → sign-in → exactly /portal/student/assignments/<UPLOAD> and /portal/parent/children/<AARAV>/assignments/<UPLOAD> with mark and files; 0 console errors, 0 refused RPCs | PASS |
| E-80 | 3.5 × 2.9 | Once only | Saving again after return sends nothing | returnedNote shown; saving new feedback after return: outbox still 2 sent; worker claimed 0; Mailpit still 1 each; pgTAP file hand-in case present (E-05 passing); cron t | PASS |
| E-72 | 2.9 | Return without a mark | The mark is optional | T4: return with empty mark + "Feedback only" → stored mark null; student and parent "No mark" + feedback; 0 console errors; T4 deleted | PASS |
| E-73 | 2.2, 2.9 | No maximum | A file hand-in without a max mark | T5 (no max): no Mark field; Return works (feedback only); API mark → no_marks; T5 deleted | PASS |
| E-74 | 2.8, 2.9 | Not handed in | Tutor opens a student who hasn't handed in | Leo and Isla: "Not handed in yet. You can mark it once the student hands in their files."; no files card; no Return; Isla's in-progress file not shown; 0 console errors | PASS |
| E-75 | 2.9, 2.13 | Online unchanged | Online submission page with no files | WORD (online, submitted, no files): "Files handed in" + "No files handed in"; no overall Mark field; Score line present; answers shown; 0 console errors | PASS |
| E-76 | 2.10, 2.7 | Parent: in progress | Parent sees attachments, not the child's draft files | parent (Aarav in progress, 2 files): attachment shown and downloads; child's draft files not shown; JSON files [] unfinishedUploads []; 0 console errors | PASS |
| E-77 | 2.10 | Parent: handed in | Read-only list once submitted and returned | after hand-in: "Files handed in" lists both; 0 inputs, 0 Remove, 0 Add files, 0 Try again; Download works; after return: 15 / 20 + feedback + the same read-only list; 0 console errors | PASS |
| E-78 | 2.10 | Parent: other kinds | Paper shows attachments only; online shows files once submitted | paper FRACP: attachment only, no files list; online FRACQ submitted with a file: child's file read-only; 0 console errors; FRACP/FRACQ clean | PASS |

### Phase 8 — item 3 cross-check (Mailpit)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|

### Phase 9 — delete cascade, links, parallel, removed student

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-81 | 2.14 | Delete in the UI | Deleting an assignment deletes every file | T6 (2 attachments, 2 handed-in files, 1 unfinished upload, returned → outbox rows): tutor deletes in the UI → exactly 1 POST /functions/v1/assignment-files 200 {removedObjects:5, leftoverObjects:0}; lands on the class's assignments tab; objects, files, results, outbox and the row all 0; 0 console errors | PASS |
| E-82 | 2.14, 2.11 | Function refusals | Who can delete, and bad requests | anon 401; GET 405; bad JSON 400 invalid_request; unknown action 400; assignmentId "x" 400; random uuid 200 not_found; STU, PAR, ISL, IPA, TU2, AD1 → 200 not_found with objects unchanged (2); AD2 deletes {removedObjects:2}. CORS: OPTIONS answers ACAO "*" for both origins, set by the local gateway (Server: kong/2.8.1); account-admin gets the identical "*", and the function's own header can't be isolated locally (no curl in the edge container). By code, _shared/cors.ts sets it only for ALLOWED_ORIGINS (local: localhost:5173, 127.0.0.1:5173, localhost:3000) | PASS (ruling) |
| E-83 | 2.14 | Many objects | More than one batch (05 §6 #5) | 101 objects (service key) → function {removedObjects:101, leftoverObjects:0}; objects 0 | PASS |
| E-84 | 2.14 | Draft delete | A draft with attachments deletes cleanly | T9 draft in the interview class with 2 attachments: admin deletes in the UI → 200 {removedObjects:2}; objects 0; row gone; 0 console errors | PASS |
| E-85 | 2.14, 2.11 | Removed from class | Files stay stored but hidden; nobody adds or removes (XR, run last in this phase) | (run after E-93; independent) XR applied by admin in the class Students tab (tutors can't remove students; 0 console errors): STU and PAR views refused (STU 500 P0002 — pre-existing, see observations; PAR 403); STU get/sign FX and FY refused; PAR sign FY refused; STU upload "403"; student_remove_file FX refused (not_found, fix b005750); del FX removed 0; TUT still signs submitted FY; TUT can't see in-progress FX; objects/rows unchanged 2,1,1,1; XR restored with the saved enrolled_at; STU sees FX again | PASS |
| E-86 | 2.11, 2.12 | App's link | The link the app makes lasts 60 s and downloads | student (own) and tutor (handed-in file): the app's sign request body {"expiresIn":60}; token life 60; download=own.pdf; GET 200 "attachment; filename=…own.pdf…"; Content-Type application/pdf; X-Content-Type-Options absent locally (recorded); 0 console errors | PASS |
| E-87 | 2.11 | Expiry | Links expire | +50 s → 200; +62 s → 400 InvalidJWT "exp" claim check failed; link to a deleted object → 400 (statusCode 404, Object not found) | PASS |
| E-88 | 2.11 | Lifetime set by the caller | Direct API with a long lifetime | STU life 604800 and TUT life 604800 recorded (known non-bug 15); ISL refused | PASS |
| E-89 | 2.12 | Type spoofing | An HTML page stored as a "PDF" is still only a download | HTML bytes stored and registered as report.pdf; app download: Content-Type application/pdf, Content-Disposition attachment, 0 dialogs, page stays on localhost:5173; opening the signed URL directly: a download, 0 dialogs. .pdf path with image/png: upload 200, register 200 (recorded for Security); 0 console errors | PASS |
| E-90 | 2.4, carry-over 3 | Parallel API | Soft cap lets parallel uploads through; register caps at 5 | parallel: 6 of 6 stored (soft cap, non-bug 2); registered exactly 5, 1 too_many_files; unfinishedUploads 1; page shows 1 unfinished row, removed; objects 5, unregistered 0; 0 console errors | PASS |
| E-91 | 2.4 | Two tabs | Two tabs each add 3 files at the same moment | two tabs × 3 PDFs at once: registered 5 (≤ 5); every unregistered file has a message on its row; after reload rows 5, objects 5, 0 unfinished; 0 pageerror (console: 1 × "Failed to load resource … 400" for the refused 6th upload — ruling R1) | PASS |
| E-92 | 2.1 | Staff in parallel | Tutor and admin attach 3 each at once | tutor ×3 + admin ×3 parallel attachments: rows 5 (≤ 5); outcomes ok×5, too_many_files×1; T10 deleted | PASS |
| E-93 | 2.6 | Hand-in race | A submit racing with uploads never leaves a file registered after hand-in | 5 race trials: all submitted; no file registered after submitted_at (t ×5); late registers all already_submitted; leftover unregistered objects 3, 0, 3, 3, 3 (non-bug 3). Last step: XA–XD restored (4 auth users and their 7 audit rows deleted; Isla/Leo consent columns null); profiles 6, guardians 2 = snapshot | PASS |

### Phase 10 — UI at phone and desktop sizes (D)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-94 | 2.15, 2.12 | Layout | New screens at 360, 375 and 1280, light and dark | 11 screens × 360/375/1280 × light/dark = 66 captures, every one: overflow 0, exactly 1 h1, 0 console errors, Add files / Hand in / Download / Remove / Return / Mark field / dialogs inside the viewport width; dark captures body rgb(11, 18, 32), light rgb(255, 255, 255). Screenshots evidence/<nn>-<screen>-<w>-<theme>.png; looks for Saurabh (S2). Note: on screen 06 the planned refusal row isn't visible, because a second pick clears earlier refusal rows (FilesCard addPicked, by design); the capture shows 2 files, 1 unfinished and 1 "Uploading…". Non-bug 1 (DEV badge over "…rav Demo" at 360) seen, not raised | PASS |

### Phase 11 — production build (P)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-95 | Smoke | Page sweep | Every sitemap URL at 375 and 1280 | 14 sitemap URLs × 375/1280 = 28 loads: all 200, overflow 0, 1 h1, robots meta 0, 0 console errors — with the Vercel Analytics stand-in used in items 1 and 3 (/_vercel/insights/* answered with an empty 200 script; that path exists only on Vercel; without it every page logs a 404 + refused script) | PASS |
| E-96 | Regr. | 404 / robots | One robots meta (BUG-1) | /does-not-exist: 1 robots meta, status 404; /subscribed: 1 robots meta | PASS |
| E-97 | B17 | Privacy | Uploaded-work sentence in the built page | "Only the student can see a file until they hand it in" 1; "Photos are shrunk in the browser before upload, which also removes location data" 1; item 3's sentences present ("These are service emails", Resend); privacy.test.tsx 7 passed. Wording approval: Saurabh (S3) | PASS |
| E-98 | 2.11 | Headers and CSP | Portal pages stay private; hosted uploads are allowed by the CSP | /portal/student/assignments/x and /portal/assignments/x: 200 with Content-Security-Policy, X-Robots-Tag noindex, nofollow, Cache-Control no-store; vercel.json connect-src 'self' https://unzjnxctkyahtmrkinyr.supabase.co (upload, sign, register are fetch calls); download is a navigation; form-action 'self'. Live check is release step 5 | PASS |

### Phase 12 — regression and close-out (D running)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-99 | 3.1, 3.3 (regr.) | Item 3 paper return | Item 3 E-20/E-21 still pass | tutor sets Aarav's paper mock to Returned in the UI; outbox parent+student pending; worker sent 2; Mailpit student 1, parent 1, tutor 0, admin 0; subjects "Your work has been marked: Reasoning mock test 1" / "Aarav's work has been marked: Reasoning mock test 1"; no 42 / feedback in either; 0 console errors | PASS |
| E-100 | 3.4 (regr.) | Item 3 link round trip | Item 3 E-22 still passes | signed out → /portal/login?next=…; after sign-in exactly /portal/student/assignments/<MOCK> and /portal/parent/children/<AARAV>/assignments/<MOCK> with title and mark; wrong roles (parent on the student link, tutor on the parent link): no data; 0 console errors on every leg; X2 restored (marked, outbox rows deleted), cron t | PASS |
| E-101 | Regr. (item 3 E-110) | Wrong roles, strict | Family pages refuse wrong roles without refused calls, incl. the file hand-in | strict: parent@ on the student UPLOAD and WORD pages, tutor@ and student@ on the parent UPLOAD page: "You don't have access to this page", 0 refused RPCs, 0 Storage calls, 0 console errors (4 legs); right roles: page with title and Attachments, all RPCs 2xx, 0 console errors (2 legs) | PASS |
| E-102 | Regr. | Online and paper as before | Existing assignments still work | student WORD (waiting), PATT (returned, mark), FRACP (paper note) load; FRACQ answer saved and kept after reload; home chip "1 of 5 answered" (closes E-38's note); parent Aarav PATT and Noah PERS load; tutor marks Isla's paper mock Marked 30 in the UI (reset to submitted after); online submission page loads; online and paper drafts: publish texts exact, published, deleted through assignment-files (200); 0 console errors (student, parent, tutor). First attempt stopped on a test locator (two Delete buttons on a draft with a question); rerun clean | PASS |
| E-103 | Smoke | Sign-in | Every seeded role signs in; inactive refused | admin@ → /portal/admin; newadmin@ → two-step set-up; tutor@ → /portal/tutor; student@ → /portal/student; parent@ → /portal/parent; each still signed in after reload; 0 console errors; inactive@ refused "Email or password is incorrect.", stays on /portal/login, no auth keys in localStorage | PASS |
| E-104 | Regr. | E2E | Full E2E suite, then hygiene | E2E @ 488dde1: 9 passed, 0 failed (1.9 min); hygiene posts/enquiries/profiles e2e-% 0, e2e-item2 assignments 0 | PASS |
| E-105 | DoD | Final check | DB and function suites once more after all fixtures | db:test 14 files / 612 tests PASS; test:functions chain 209 ok, 0 NOT OK; bucket 0 afterwards; cron t; service_role grant t | PASS |
| E-106 | Close-out | State | End state equals the start snapshot | snapshot-end equals snapshot-start (no diff: profiles 6, guardians 2, enrolments 7, assignments 9, results 5, answers 6, posts 1, outbox 2 sent, Aarav's 3 results, both cron jobs true); objects 0; assignment_files 0; UPLOAD due +5; maths enrolments 3; git status: only BUG-10..12 and the evidence folder (TSR not yet written) | PASS |

### Fix cases (review-5-item-2 and 06-security-item-2; E-107 onwards)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-107 | 2.5 / review-5 #1 (`1a62f44`) | Transparent PNG | A transparent picture is stored on white, not black (phase 6, after E-58) | clear.png (fully transparent) stored clear.jpg image/jpeg; pixels at corner and centre all ≥ 250 (white) | PASS |
| E-108 | 2.11 / review-5 #2 (`7ff4736`) | Error per operation | Download of a vanished file; Remove refused after hand-in (phase 5, after E-50) | (a) Download after the object was deleted (row kept): "We couldn't find that. It may have been removed, or you may not have access." (notFound), not fileNotAllowed; (b) after an API hand-in, Remove on the unfinished row → "You don't have permission to do that." (notAllowed), object stays; 0 console errors | PASS |
| E-109 | 2.14 / review-5 #3 (`a8add27`) | Delete warning | The delete dialog says files go too (phase 9, with E-81) | (all 3 legs) file hand-in (E-81), online draft and paper draft (E-102): delete dialog text exact | PASS |
| E-110 | 2.6 / review-5 #4 (`7a90c98`) | Hand in while uploading | File hand-in and online work (phase 7, after E-63) | (1) file hand-in: disabled during upload, enabled after, objects = rows, unregistered 0; (2) online FRACQ (562b4cb): Hand in disabled during upload, enabled after, objects 1 = rows 1, unregistered 0; 0 console errors | PASS |
| E-111 | 2.14 / review-5 #5 (`58267fd`) | Delete order | A refused delete never touches Storage (phase 9, after E-82) | every refused caller in E-82 left the object count unchanged (6 checks); index.ts: serviceClient() at line 42, after the if (!deleted.data) check at line 38; ADR-0003 decision 6 amendment: "the list runs after a successful delete". (The scripted ADR check's FAIL was its regex wanting "after the delete") | PASS |
| E-112 | 2.12 / security S1(a) (`54e65d1`) | Unsafe names (API) | The database refuses control, bidi and slash characters (phase 3, after E-20) | (run late, after E-106; independent) student registers names with RLO, BEL, NEL, DEL, RLM, LRI, / and \ → invalid_input ×8 (objects removed); 'Aarav’s working – Q1 ✓.pdf' and '👩‍🏫 notes.pdf' → 200; staff RLO name → invalid_input; only the 2 allowed registered; cleaned (objects 0) | PASS |
| E-113 | 2.12 / security S1(a) | Unsafe names (browser) | Refused before upload (phase 5, after E-49) | student and tutor: "answers‮gnp.pdf" and "a\b.pdf" → unsafeName text exact; 0 Storage POSTs; objects 0; 0 console errors | PASS |
| E-114 | 2.12 / security S1(b) (`7ff4736`) | Download name by stored type | The download's extension matches what's inside (phase 9, after E-86) | student and tutor, all registered through the API: answers.exe → answers.pdf, report → report.pdf, scan.pdf (image/png) → scan.png, essay.pdf (DOCX) → essay.docx — the same in suggestedFilename, download= and Content-Disposition; 0 console errors | PASS |
| E-115 | 2.14 / security S5 (`7ff4736`) | Function logs | No paths in the logs (phase 9, after E-83) | edge-runtime logs since E-81: 0 path matches (saved e115-edge-logs.txt); assignment-files/*.ts has only console.error: the leftover line (index.ts:58, count, id, failure.name, failure.statusCode) and "assignment-files failed" (index.ts:91–95, multi-line, so the scripted grep missed it — checker slip); no console.log. A real leftover can't be forced locally; covered by E-06's remove.ts unit checks and E-122's -1 line | PASS |
| E-116 | 2.11 / security S6 (`7ff4736`) | No caching | Files are stored uncached (phase 5, after E-42) | 3 app uploads (STU PDF, STU photo, TUT attachment) all cacheControl max-age=0; the download response has no max-age=3600 (Cache-Control header absent locally); 0 console errors | PASS |
| E-117 | 2.14 / 03 §2.4 (`b005750`) | Removed student, unregistered file | E-85 extended (phase 9, inside E-85) | before XR an unregistered UX on UPLOAD; after XR: student_remove_file FX → not_found; del UX → 200, removed 0; nothing changed; after the restore both removals in the UI work (rows 0, objects 0); 0 console errors | PASS |
| E-118 | 2.4 / 0-byte (`e178b17`) | Empty files | Empty PDF and JPEG refused before upload; API refuses too (phase 5, after E-47) | empty.pdf and empty.jpg → empty message (not photoUnreadable), 0 POSTs; API :0 object → register file_empty; cleaned | PASS |
| E-119 | B17 / security S3 (`2dcb3e1`) | Privacy wording | The updated sentences are in the built page (phase 11, with E-97) | built privacy page: "Students can upload photos, PDFs or Word documents of their work, and tutors can attach worksheets." 1; "PDFs and Word documents are stored as they are, including any details saved inside them" 1; "Files are stored privately with Supabase (Sydney)" 1; old "photos or PDFs of their work" 0; privacy.test.tsx passes | PASS |
| E-120 | 2.6 / R2-4 (`562b4cb`) | Hand in during a removal | Hand in is held while a file removal runs (phase 7, after E-110) | in-page sampling every 150 ms: Hand in disabled=true from the click through the 4 s Storage DELETE (rpc 106 ms, DELETE 108→4120 ms), enabled at 4247 ms; rows 1 = objects 1; unregistered 0. (The scripted run's FAIL measured too late: Playwright's click() returned only after the DELETE finished; evidence e120b.log.) Seen here too: BUG-12 ghost row | PASS |
| E-121 | 2.12 / R2-6 (`2613ec1`) | Download names with dots | Only a real extension is swapped (phase 9, after E-114) | "Chapter 3.2 notes" (DOCX) → "Chapter 3.2 notes.docx"; "report.2026" (PDF) → "report.pdf"; the same in suggestedFilename, download= and Content-Disposition; 0 console errors | PASS |
| E-122 | 2.14 / R2-1 (`e256333`) | Failed list after delete | A failed clean-up after a successful delete is a 200 with -1, logged without paths (phase 1, with E-05/E-06) | script: "A failed list after the delete reports 0 removed and an unknown leftover (-1)" ok and "A delete whose clean-up can't list the folder still succeeds, with leftoverObjects -1" ok; edge log "assignment-files: objects left -1 0c601a96-… unknown 42501"; path matches 0; service_role grant t; leftover object cleaned (bucket 0) | PASS |

## Defects

| Bug | Case | Severity | Summary |
|---|---|---|---|
| [BUG-10](bugs/BUG-10.md) | E-49 | Minor | Non-ASCII file names download with percent-escapes (`Aarav%E2%80%99s working…pdf`). storage-js 2.117.2 `createSignedUrl` encodes the `download` name twice (`URLSearchParams`, then `encodeURI`). Storage itself is correct when given a once-encoded name |
| [BUG-11](bugs/BUG-11.md) | E-42 | Major | A `.docx` (or `.pdf`) whose browser type is empty passes the browser check but is refused by Storage, with "This type of file can’t be added…". For a `Blob`, storage-js sends `FormData` and ignores `contentType`, so the part carries the empty type. AC-2.4 / 03 §2.6 name this case |
| [BUG-12](bugs/BUG-12.md) | found in E-120 (no frozen case fails on it) | Minor | A file removed in the same visit it was uploaded comes back as a ghost "name · Uploaded" row until reload (FilesCard pending list). Data correct |

**Suggested round 2 case:** E-123 for BUG-12. Upload two files, remove one without reloading: no row for the removed name, on the student card and on the tutor's Attachments card.

## Rulings needed (team lead)

1. **R1, console lines from forced or designed failures.**
   - The lines: E-40 (forced network abort) and E-41 (forced 500) each log one Chromium line, "Failed to load resource …". E-66's refused Back to draft logs one "Failed to load resource … 400".
   - Why they appear: that refusal is the existing R3b flow, unchanged by item 2. The app itself logs nothing.
   - The informational lines in E-62 and E-91 come from requests the database refuses by design. Those cases ask only for 0 `pageerror`, and pass on that.
   - Recommendation: accept, as item 3 accepted fault-injection legs. Under a fully strict reading E-40, E-41 and E-66 fail.
2. **R2, E-82's CORS leg can't be measured locally.**
   - What happens: the local gateway (`Server: kong/2.8.1`) answers every function's `OPTIONS` and POST with `Access-Control-Allow-Origin: *`. The existing `account-admin` function gets the identical answer.
   - What I could check: the function's own header can't be isolated, because the edge container has no `curl`. By code, `_shared/cors.ts` sets it only for `ALLOWED_ORIGINS`.
   - Recommendation: accept the function-level legs as measured, and add a hosted CORS check (an evil `Origin` gets no echo) to release step 5.
3. **R3, BUG-12 has no frozen case.** Add E-123 at round 2 (above)?

**Team lead rulings (2026-10-26):**
1. **R1: accepted, narrowly.** The browser's own "Failed to load resource" line for a request the test *forced* to fail (E-40 abort, E-41 500) is not an app error; this matches item 3's fault-injection legs. E-66's line comes from a refusal the server must make, because the app can't know in advance that the tutor has acted. Every leg still needs 0 `console.error` from app code and 0 `pageerror`. The item 3 E-22 ruling still stands: a request the app should never have sent (wrong role, signed out) fails the case.
2. **R2: accepted.** E-82's function-level legs pass as measured. The unknown-origin CORS check (no `Access-Control-Allow-Origin` echo for an evil `Origin`) goes into go-live §7b as a release step 5 box.
3. **R3: yes.** Add E-123 at round 2, covering the student card and the tutor's Attachments card.
4. **Round 1 stands at 120/122 = 98.4%.** BUG-10, BUG-11 and BUG-12 go to the Developer, then every case is re-run.

## Observations (not item 2 bugs)

1. `student_assignment` on an assignment the student can't see answers **HTTP 500** (`P0002 not_found`). That's R3b `20261007090321`, unchanged by item 2, seen in E-15 and E-85. `parent_child_assignment` was moved to `42501` by item 3's BUG-7. The same change for the student RPC is a possible follow-up: a removed student opening an old link gets a 500.
2. `X-Content-Type-Options` is absent on local Storage downloads (E-86). Downloads are still `Content-Disposition: attachment` with the stored type. Check on hosted Storage at release step 5 (Security S6).
3. A `.pdf` path uploaded as `image/png` registers (E-89): `check_work_file` checks only the declared type. The download name follows the stored type (E-114), so it saves as `.png`. Recorded for Security.
4. Racing a hand-in against uploads (E-93) leaves unregistered objects nobody can remove until the assignment is deleted (known non-bug 3; Later sweep).

## Not covered

From the plan's §4:
- real phone photos, the phone camera picker and iPhone HEIC on Safari (release step 5);
- the hosted migration, bucket, policies and function;
- the production CSP with real uploads;
- a Deno type-check;
- Safari, Firefox and real devices;
- virus scanning;
- Free-plan capacity (B3).

Also:
- the hosted CORS (R2);
- `X-Content-Type-Options` on hosted Storage.

## End state

- Bucket `assignment-files` empty (0 objects); `assignment_files` 0 rows.
- `e2e-item2-*` accounts and assignments deleted (0).
- Snapshot identical to the start (`snapshot-start.txt` vs `snapshot-end.txt`: no diff).
- Both cron jobs `true`; `service_role` grant on `assignment_storage_objects` `t`.
- Dev server and P server stopped.
- TSR, BUG-10..12 and evidence left uncommitted for the team lead.

Evidence: `docs/test-reports/2026-10-26-feature-homework-file-uploads/evidence/`. It holds:
- `case-results.txt`, one line per case;
- phase logs `p3a`–`p12`, `e2e.log`, `fullcheck.log`;
- the E-94 screenshots, `photos-*.png`, the E-10 dry-run output and the E-115 edge logs;
- the bug logs `e42b.log`, `e49b.log`, `ghost.log` and `bug12-ghost-row.png`.

---

## Round 2

- Date: 2026-10-26 · Branch: `feature/homework-file-uploads` @ **`5dbb72c`** (plan commit adding E-123); app code = **`4817dc7`**. Item 2 is still held: nothing merged or pushed.
  - Descends from `2cf8598`, `2613ec1`, `53a08e7`, `a318c40` and `4817dc7` (`merge-base --is-ancestor` exits 0 for each).
  - Gate-bug fix commits: `53a08e7` (BUG-11 + BUG-10, `assignment-files.service.ts`) and `a318c40` (BUG-12, `FilesCard`); `4817dc7` records them (05 §10). Go-live CORS box: `4359a0e`.
- Plan: E-123 added for BUG-12 (ruling R3) in `5dbb72c` (`docs(delivery): add E-123 to the item 2 test plan`, plan file only). Header build updated; no existing case changed or weakened. **123 cases.**
- Environment and rules as round 1:
  - local stack only, from a fresh `pnpm db:reset` with the local post put back;
  - local `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY` from `supabase status -o env`;
  - hosted project, `supabase/.env.deploy` and real keys untouched; `deploy.sh` only as the fake-CLI dry run;
  - evidence in `docs/test-reports/2026-10-26-feature-homework-file-uploads/evidence/round2/` (secret scan: 0).
- Full check → **PASS**, exit 0.
  - format clean · lint 0 problems · typecheck clean · production build OK (0 hosted refs in the JS) · bundle check `done`;
  - `pnpm test` **55 files, 476 tests**;
  - `db:test` **14 files, 612 tests, PASS**;
  - `test:functions` **209 ok, 0 failed** (assignment-files 40);
  - E2E **9/9** (`488dde1`), 0 `e2e-%` rows left;
  - final re-run (E-105): same counts.
- **Result: 123 / 123 PASS (100 %).** Four passes rely on the team lead's rulings: R1 for E-40, E-41 and E-66 (forced-failure or must-refuse "Failed to load resource" lines only; 0 app `console.error`, 0 `pageerror`), and R2 for E-82 (CORS recorded only; hosted check in go-live §7b). E-62 and E-91 also show must-refuse lines and pass on their own expectation (0 `pageerror`).
- **Bugs:**
  - **BUG-10 FIXED** (E-49: once-encoded `download=`; "Aarav’s working – Q1 ✓.pdf" saves under that exact name).
  - **BUG-11 FIXED** (E-42: empty-type `.docx` and `.pdf` upload and are stored as DOCX/PDF).
  - **BUG-12 FIXED** (E-123: no ghost row on the student or tutor card).
  - **No new bugs** (no BUG-13).
- **Verdict: APPROVED (auto), held for B3.** Team lead gate, 2026-10-26: 123/123 = 100 % and the full check is green. Per 04-plan §2, item 2 stays unmerged and unpushed on `feature/homework-file-uploads` until Saurabh approves Supabase Pro (Q3/B3). Then T2.15 refreshes it from `develop` and re-runs the gate before the `develop` merge.

**Round 2 harness notes.**
1. **Checker fixes before the run.** Round 1's checker slips were corrected in the scratch scripts only (`18.0` numeric, Postgres `true`/`false` text, the ADR and multi-line `console.error` regexes, E-38's not-started chip). E-82's CORS lines were made "record only" per R2. No case's expected value changed.
2. **E-120** used the in-page sampler, the round 1 corrected measurement, because a Playwright `click()` blocks until the held DELETE returns.
3. **Re-runs inside round 2 (both test-side):**
   - **E-39:** the 50 ms poll missed the short "Uploading…" state. Re-run with an in-page MutationObserver, which saw Getting ready… → Uploading… → Uploaded.
   - **E-42:** the first pass's FAIL was the checker reading a 5-character path suffix (`0.jpg`); the stored data was already right.
4. **Order:** E-112 ran after E-85, before the XA–XD restore; it's independent. E-79/E-80 ran straight after E-71 as frozen.
5. **Clean-up:**
   - XA–XD were deleted, with their 7 audit rows; Isla's and Leo's consent columns were cleared.
   - Every temp assignment was deleted through the function; the bucket is empty.
   - The end snapshot equals the start (no diff), and both cron jobs are active.
   - The dev and production servers are stopped.
   - The admin activity log keeps the real records of this round's consents and `student@`'s deactivate/reactivate.
6. **S1–S4 unchanged:**
   - S1: no real photos supplied; the synthetic set passed.
   - S2: round 2 screenshots in `evidence/round2/`.
   - S3: B17 wording pending with Saurabh.
   - S4: the stale-tab Remove message is still `alreadySubmitted`, "…so answers can’t change.".

### Round 2 — results

#### Phase 0 — safety guards (stop the run if any fails)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-01 | §0.3, safety | Local only | Build env, E2E env and shell point at the local stack only | URL http://127.0.0.1:55321; key matches; E2E .env all local; supabase.co 0; no secret names in shell; project-ref file 20 B (no banned command run) | PASS |
| E-02 | §0.3 | Local config, snapshot | Mailpit only; item 2 starts empty; snapshot | mailpit + localhost SITE_URL; RESEND unset; objects 0, files 0, results on UPLOAD/FRACQ/TABLES 0, due +5; snapshot (profiles 6, guardians 2, enrolments 7, assignments 9, results 5, answers 6, posts 1, outbox 2; cron t/t) | PASS |
| E-03 | §0.3 | Secrets file | `.env.deploy` untouched and ignored; banned commands absent | .env.deploy ignored (0), never opened | PASS |
| E-04 | 04 §2 r1–3 | Held branch | Branch is held; migration sorts last | feature/homework-file-uploads; not in develop; 0 remote branches; migration last; descends from 2cf8598, 2613ec1, 53a08e7, a318c40, 4817dc7; HEAD 5dbb72c | PASS |

#### Phase 1 — repo checks

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-05 | 2.16, DoD | Full check | Repo full check | exit 0; format clean; lint 0; typecheck clean; prod build OK (0 hosted refs in JS); pnpm test 55 files / 476 tests; db:test 14 files / 612 tests PASS; test:functions 209 ok, 0 NOT OK (assignment-files 40); errors.imageTooLarge count 2 | PASS |
| E-06 | 2.4, 2.11, 2.14 | Script | Storage script on its own, and it leaves nothing | 40 ok, 0 NOT OK, exit 0; parallel 6 of 6 past the soft cap; objects 0; test-files assignments 0; UPLOAD result empty | PASS |
| E-07 | 2.16 | Bundle | Public pages load no MUI or supabase-js | bundle check "done"; SB=dist-DvjAMUvs.js MUI=portal-AtbUrLmY.js | PASS |
| E-08 | 2.16 | Wording, tests | No TODO/`[TBC` shipped; text from constants; tests co-located | [TBC 0; +TODO 0; 13 test files present, each next to its source | PASS |
| E-09 | §0.1 | Scope guard | Only the intended config changed | templates/vercel.json/serve.railway.json unchanged; config.toml only the assignment-files block (4 lines); deploy.sh only the FUNCTIONS line | PASS |
| E-10 | §0.1 | `deploy.sh` (fakes) | Dry run deploys the new function and nothing else changes | bash -n 0; sandbox .env.deploy absent; fakes resolve; dry run exit 0; step 5/6 "account-admin leads notifications assignment-files"; secret matches 0; calls.log absent; sandbox removed | PASS |
| E-11 | 2.11, 2.7 | DB objects | Bucket private, policies and grants as designed | bucket f\|10485760\|5; policies DELETE/INSERT/SELECT {authenticated}, no UPDATE, no anon; anon execute false ×6; authenticated true except assignment_storage_objects; table insert f, anon select f | PASS |

#### Phase 2 — fixture accounts (D running)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-12 | 2.11 | Fixtures | Apply XA–XD through the real invite flows | isla student active, islap parent active (guardian of Isla), tutor2 tutor active, leo student invited; Leo's invited token saved; 0 console errors on each join and the admin pages | PASS |

#### Phase 3 — API permission matrix (AC-2.7, AC-2.8, AC-2.11)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-13 | 2.1, 2.3 | Fixture XS | Build the in-progress state through the app's own two steps (upload, then register) | all checks ok (p3a.log, 239 checks across E-13–E-25; matrix as round 1) | PASS |
| E-14 | 2.7, 2.11 | Read: table | `assignment_files` rows per actor (IP) | all checks ok (p3a.log, 239 checks across E-13–E-25; matrix as round 1) | PASS |
| E-15 | 2.7, 2.10, 2.11 | Read: family views | View JSON per family actor (IP) | all checks ok (p3a.log, 239 checks across E-13–E-25; matrix as round 1) | PASS |
| E-16 | 2.7, 2.11 | Read: Storage | `list`, `get`, `sign` per actor per object (IP) | all checks ok (p3a.log, 239 checks across E-13–E-25; matrix as round 1) | PASS |
| E-17 | 2.11 | No public URL | Nothing is public | all checks ok (p3a.log, 239 checks across E-13–E-25; matrix as round 1) | PASS |
| E-18 | 2.3, 2.11 | Write matrix | Uploads per M-W (IP) | all checks ok (p3a.log, 239 checks across E-13–E-25; matrix as round 1) | PASS |
| E-19 | 2.3, 2.11 | Path rules | Odd paths refused (as STU) | all checks ok (p3a.log, 239 checks across E-13–E-25; matrix as round 1) | PASS |
| E-20 | 2.3, 2.4, 2.11 | Register rules | The register RPC refuses what it should | all checks ok (p3a.log, 239 checks across E-13–E-25; matrix as round 1) | PASS |
| E-21 | 2.7, 2.11 | Remove rules | Only the owner removes, and only through the RPC (IP) | all checks ok (p3a.log, 239 checks across E-13–E-25; matrix as round 1) | PASS |
| E-22 | 2.7 | Replace, move, copy | No overwrite (IP) | all checks ok (p3a.log, 239 checks across E-13–E-25; matrix as round 1) | PASS |
| E-23 | 2.11 | Deactivated | A deactivated account sees and does nothing (XU) | deactivated in the UI (0 console errors); with the saved token: view 403 not_student; FA/A1 get+sign 400; upload "403"; register/remove/submit 403 not_student; objects 6, rows 5, in_progress; reactivated, student@ signs in, active | PASS |
| E-24 | 2.11 | Invited | A still-invited account sees nothing (XD) | all checks ok (p3a.log, 239 checks across E-13–E-25; matrix as round 1) | PASS |
| E-25 | 2.1, 2.11 | Draft attachments | Families see attachments only once published (XT) | all checks ok (p3a.log, 239 checks across E-13–E-25; matrix as round 1) | PASS |
| E-26 | 2.6, 2.7 | Submitted read matrix | Apply XS2: Aarav submits; read again | submitted (no auto-return), outbox 0, SUB read matrix (p3b.log) | PASS |
| E-27 | 2.6, 2.7 | Locks after hand-in | Nobody adds, removes or replaces | every lock after hand-in holds; ISL adds+removes her own (p3b.log) | PASS |
| E-28 | 2.7, 2.9 | Returned | Apply XS3: tutor returns with a mark; read and lock again | returned 18.0 by tutor; reads as SUB; locks hold; cron t (p3b.log) | PASS |
| E-29 | 2.8 | Staff close-out refused | Staff can't set Submitted/Marked on a file hand-in; drafts stay hidden | invalid_status ×6; Isla in_progress; FI hidden from TUT/AD2/IPA (p3b.log) | PASS |
| E-30 | — | Restore XS | Clean the matrix state | reset_work UPLOAD objects=0 rows=0; D1, E1 removed (RPC 200 + del); bucket 0; files 0 | PASS |

#### Phase 4 — tutor attachments and the file hand-in type (D)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-31 | 2.2 | Create file hand-in | Tutor creates a File hand-in draft (XT `e2e-item2-T2`) | dialog texts exact; 0/1001 refused; abc can't be typed; 20 saves; draft note, no Questions editor, staff empty text; DB true\|20\|draft; 0 console errors | PASS |
| E-32 | 2.2 | Type lock | Switch rules in the UI and the API | draft switch off/on; RATIO no switch; API RATIO flag → file_handin_has_questions; question on a file hand-in (app columns) → file_handin_has_no_questions; RATIO false\|2; published: switch disabled + locked hint; API → assignment_published | PASS |
| E-33 | 2.1, 2.12 | Attach and remove | Tutor attaches to the draft T2 | sizes 1 KB / 2 KB / 1 KB; HTML name literal, 0 img, 0 dialogs; Remove dialog text; Cancel keeps; confirm removes; 5 attachments; 6th refused, 0 POSTs; 0 console errors | PASS |
| E-34 | 2.1, 2.2 | Publish | Publishing a file hand-in; attachments stay editable | publish text exact; published; remove + add on published work | PASS |
| E-35 | 2.1 | Attachments on paper and online | Every kind takes attachments; families download them | student + parent download worksheet.pdf on paper and online (name, bytes, URL unchanged); no Remove/inputs; removed again; 0 console errors | PASS |
| E-36 | 2.13 | Empty states | "No files attached" for families | "No files attached" on FRACP, WORD, PATT for student and parent; 0 console errors | PASS |
| E-37 | 2.1, 2.11 | Admin and other tutor in the UI | Admin manages any class; tutor2 sees nothing | admin adds/removes; tutor2 sees no T2 data and no list entry; 0 console errors | PASS |
| E-38 | 2.2, 2.3 | Student home | Kind-based chip and action | T2/UPLOAD "Upload your work" + Start; after an API file Continue; paper chip + Open; online not started: Start, no answered chip (in-progress only, as on develop); T2 deleted via the UI (function 200); 0 console errors | PASS |

#### Phase 5 — student uploads and file checks (D, clean start before each case)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-39 | 2.3 | Upload states | First file on `$UPLOAD` | (re-run with an in-page MutationObserver: the first run's 50 ms poll missed the short states) states Getting ready… → Uploading… → Uploaded; Download + Remove; 1 KB; 1 POST + 1 register; DB in_progress; 0 console errors | PASS |
| E-40 | 2.3 | Try again | Upload failure, then Try again | forced abort: "We couldn't reach the server…" + Try again; nothing stored; Try again → rows 1/objects 1; only console line is Chromium's ERR_FAILED for the forced abort; 0 app console.error, 0 pageerror | PASS (R1) |
| E-41 | 2.3 | Register failure | The upload works, the register fails | forced 500 on register: error + Try again; object removed (0/0); no unfinished row; Try again → 1/1; only console line is the forced 500's "Failed to load resource"; 0 app errors | PASS (R1) |
| E-42 | 2.4 | Allowed types | Every allowed type is accepted | BUG-11 FIXED: PDF, typed DOCX, empty-type DOCX (type '' confirmed) → application/vnd…wordprocessingml.document .docx, JPEG; PNG→scan.jpg, WebP→photo.jpg; 0 console errors. Repro script: empty-type .docx and .pdf both "Uploaded", stored DOCX/PDF, 0 console errors. (First run's FAIL was the checker reading a 5-character path suffix) | PASS |
| E-43 | 2.4, 2.15 | Refused types | Wrong types refused before upload, each with its message | all refused types with the exact messages; HEIC + empty-type .HEIC heicUnsupported; broken.jpg photoUnreadable; 0 POSTs; no result row; 0 console errors | PASS |
| E-44 | 2.4 | Document size | 10 MB limit, on both sides of it | 10 MB+1 and 11 MB DOCX "This file is over 10 MB.", 0 POSTs; exactly 10 MB stored; 0 console errors | PASS |
| E-45 | 2.4 | 6th file | Count limit, with and without unfinished uploads | 7 at once: 5 sequential uploads, 6th/7th tooMany; with an unfinished: 4 + 5th refused; 0 console errors | PASS |
| E-46 | 2.4 | Total | 20 MB per student per assignment | third file "Files can add up to 20 MB in total.", 0 POSTs; exactly 20 MB allowed; 0 console errors | PASS |
| E-47 | 2.4 | Empty file | A 0-byte file | empty.pdf "This file is empty. Check it opens, then add it again.", 0 POSTs, nothing stored | PASS |
| E-48 | 2.4 | Server refusals | The same files refused through the API (browser bypassed) | 415 html, 415 svg, 413 11 MB, 2 MB+1 image file_too_large, 2 MB OK, files_too_large, <p1> unfinished then removed (1), 6th "403" | PASS |
| E-49 | 2.12 | Names | HTML, long and non-ASCII names | BUG-10 FIXED: "Aarav’s working – Q1 ✓.pdf" downloads under exactly that name (download= encoded once; Content-Disposition filename*=UTF-8''Aarav%E2%80%99s%20working…); HTML name literal on 3 pages + dialog; 200-char long name; 360 px overflow 0; 0 console errors on all legs | PASS |
| E-50 | 2.3, 2.7 | Unfinished upload | A stuck upload shows with Remove, for the student only | unfinished row (Remove only), hidden from parent/tutor, removed; 0 console errors | PASS |
| E-51 | 2.3 | Paper homework | No upload control on paper | paper: no input, no Add files, Attachments, paper note; 0 console errors | PASS |
| E-52 | 2.3, 2.6 | Online work with files | Files are optional and lock with the answers | online with a file: submitted, read-only, tutor sees it; 0 console errors | PASS |
| E-53 | 2.3, 2.6 | Online auto-return with a file | All-multiple-choice work with a file | all-MCQ with a file: auto-returned, outbox 0, read-only, tutor + parent see it; 0 console errors | PASS |
| E-54 | 2.15 | Picker | `accept`, no `capture`, keyboard | accept exact, no capture, multiple; LABEL tabindex=0 role=button, Tab-reachable, Enter and Space open the chooser; accessible names; 0 console errors | PASS |

#### Phase 6 — photos (AC-2.5), `[ASSUMPTION]` synthetic 12 MP photos

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-55 | 2.5 | Stored size | Three 12 MP photos are stored at ≤ 2 MB | [ASSUMPTION] synthetic: photo-1 4,935,218 → 478,171 B 2000×1500; photo-2 5,451,223 → 550,866 B 2000×1500; photo-3 4,933,818 → 482,624 B 1500×2000; JPEG, no Exif; 3-photo total 1,511,661 B; 0 console errors | PASS |
| E-56 | 2.5, 2.4 | Location data | EXIF and GPS are stripped | original Exif + GPS pointer; stored no Exif / no APP1 | PASS |
| E-57 | 2.5 | Rotation | A photo taken upright stays upright | photo-rotated stored 1500×2000 upright | PASS |
| E-58 | 2.4, 2.5 | Other images | Small, PNG, WebP and worst case | small 1200×900; scan.png → 2000×1500 JPEG; WebP → JPEG; noise 1,362,828 / 1,740,432 B; all JPEG, no Exif, ≤ 2 MB | PASS |
| E-59 | 2.5 | Three sample photos `[ASSUMPTION] synthetic` | AC-2.5's "three sample photos", on the synthetic set (ruling a) | [ASSUMPTION] synthetic (no real photos supplied): photo-1, photo-2, photo-rotated ≤ 2 MB, Exif 0, upright | PASS |

#### Phase 7 — hand-in, marking, parent view (D; `$UPLOAD`, clean start at E-60)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-60 | 2.6 | Needs a file | Hand in needs at least 1 file | disabled with 0 files + needsOneFile; API no_files; no result row; 0 console errors | PASS |
| E-61 | 2.6 | Confirm and hand in | Hand in asks first, then locks; never auto-returns | dialog texts; Cancel → in_progress; confirm → handed-in message; submitted, submitted_at; outbox 0; still submitted after a worker run; read-only; home "Waiting for marking" + "Handed in <date>"; 0 console errors | PASS |
| E-62 | 2.6, 2.7 | Stale tab | A second tab can't change handed-in work (self-contained, one script) | stale tab: add → fileNotAllowed text, 0 new rows/objects; Remove → "This work has already been submitted, so answers can’t change." (S4), file stays; 0 pageerror, 0 app console.error (2 "Failed to load resource 400" lines for must-refuse requests, R1) | PASS |
| E-63 | 2.6 | Hand in during an upload | Hand in is held back while a file uploads (`7a90c98`) | disabled during the throttled upload, enabled after; objects 2 = rows 2; unregistered 0; 0 console errors | PASS |
| E-64 | 2.6 | Double click | Confirming twice sends one hand-in | double-click: one submit 200, no error, submitted; 0 console errors | PASS |
| E-65 | 2.6 | Late | Late hand-in is labelled (XL) | "Late" on tutor list, tutor page, student and parent pages; 0 console errors; XL restored | PASS |
| E-66 | 2.3 | Unpublish | Unpublish blocked once a student has started | unpublish refused "Students have already started this assignment…"; still published; T3 unpublish + re-publish; T3 deleted; only console line is the must-refuse 400, 0 app console.error | PASS (R1) |
| E-67 | 2.9 | Submissions list | "Files" column | Files column Aarav 3, Isla blank, Leo blank; "Returned x of y"; 0 console errors | PASS |
| E-68 | 2.9 | Submission page | Files with Download; mark field | 3 rows Download only, downloads correct, URL unchanged, no signed URL in the DOM; Mark (out of 20) + hint; 0 console errors | PASS |
| E-69 | 2.2, 2.9 | Mark validation | Mark limits | 21/-1/20.5 refused inline; abc can't be typed; 0 and 18.5 saved; API 21 → mark_too_high | PASS |
| E-70 | 2.9 | Save without return | A saved mark isn't shown before Return | no mark shown before Return (student, parent, JSON) | PASS |
| E-71 | 2.9, 2.10 | Return with a mark | Return a file hand-in | returned 18 + "Clear working"; student/parent 18 / 20, feedback, 3 read-only files; 0 console errors | PASS |
| E-79 | 3.1 × 2.9 | Email on return | A returned file hand-in emails the student and parent | (straight after E-71) outbox parent+student pending; worker sent 2; Mailpit 1/1/0; subjects exact; no mark/feedback; links land exactly with mark + files; 0 console errors, 0 refused RPCs | PASS |
| E-80 | 3.5 × 2.9 | Once only | Saving again after return sends nothing | returnedNote; re-save: outbox 2 sent, worker claimed 0, Mailpit 1 each; cron t | PASS |
| E-72 | 2.9 | Return without a mark | The mark is optional | empty mark → null; "No mark" + feedback for student and parent; T4 deleted | PASS |
| E-73 | 2.2, 2.9 | No maximum | A file hand-in without a max mark | no Mark field; Return works; API mark → no_marks; T5 deleted | PASS |
| E-74 | 2.8, 2.9 | Not handed in | Tutor opens a student who hasn't handed in | Leo/Isla notSubmittedFiles, no files card, no Return, Isla's file hidden | PASS |
| E-75 | 2.9, 2.13 | Online unchanged | Online submission page with no files | WORD "Files handed in" + "No files handed in"; no Mark field; Score line; answers | PASS |
| E-76 | 2.10, 2.7 | Parent: in progress | Parent sees attachments, not the child's draft files | parent in progress: attachment only, child's files hidden, JSON [] / [] | PASS |
| E-77 | 2.10 | Parent: handed in | Read-only list once submitted and returned | parent after hand-in: read-only list (0 inputs/Remove/Add/Try again), download; after return mark + same list | PASS |
| E-78 | 2.10 | Parent: other kinds | Paper shows attachments only; online shows files once submitted | paper: attachments only; online submitted: child's file read-only | PASS |

#### Phase 8 — item 3 cross-check (Mailpit)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|

#### Phase 9 — delete cascade, links, parallel, removed student

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-81 | 2.14 | Delete in the UI | Deleting an assignment deletes every file | UI delete of T6 (5 objects, outbox rows): 1 POST 200 {5, 0}; lands on the class assignments tab; objects/files/results/outbox/row 0; 0 console errors | PASS |
| E-82 | 2.14, 2.11 | Function refusals | Who can delete, and bad requests | anon 401; GET 405; bad JSON/unknown action/"x" 400; random uuid not_found; STU/PAR/ISL/IPA/TU2/AD1 not_found, objects unchanged; AD2 deletes {2}. CORS recorded only: local Kong answers "*" (hosted check is go-live §7b) | PASS (R2) |
| E-83 | 2.14 | Many objects | More than one batch (05 §6 #5) | 101 objects → {101, 0}; objects 0 | PASS |
| E-84 | 2.14 | Draft delete | A draft with attachments deletes cleanly | admin UI delete of the T9 draft: 200 {2}; row gone; 0 console errors | PASS |
| E-85 | 2.14, 2.11 | Removed from class | Files stay stored but hidden; nobody adds or removes (XR, run last in this phase) | removed from class (admin UI): STU/PAR views refused; STU get/sign refused; PAR sign refused; upload refused; student_remove_file FX refused (not_found); del 0; TUT still sees FY, not FX; unchanged; XR restored with the saved enrolled_at; FX visible again | PASS |
| E-86 | 2.11, 2.12 | App's link | The link the app makes lasts 60 s and downloads | app sign request {"expiresIn":60}, life 60, download=own.pdf (now appended by the app, once-encoded), GET 200 attachment own.pdf, application/pdf; nosniff absent locally (recorded); student + tutor; 0 console errors | PASS |
| E-87 | 2.11 | Expiry | Links expire | +50 s 200; +62 s 400 "exp" claim; deleted-object link 400 (404 not_found) | PASS |
| E-88 | 2.11 | Lifetime set by the caller | Direct API with a long lifetime | STU/TUT life 604800 recorded (non-bug 15); ISL refused | PASS |
| E-89 | 2.12 | Type spoofing | An HTML page stored as a "PDF" is still only a download | HTML-as-PDF served application/pdf + attachment, 0 dialogs, stays on the site; direct URL downloads; .pdf path with image/png registers (recorded for Security) | PASS |
| E-90 | 2.4, carry-over 3 | Parallel API | Soft cap lets parallel uploads through; register caps at 5 | 6 of 6 past the soft cap; exactly 5 registered, 1 too_many_files; 1 unfinished shown and removed; objects 5; 0 console errors | PASS |
| E-91 | 2.4 | Two tabs | Two tabs each add 3 files at the same moment | two tabs: 5 registered; every other file has a message; after reload 5/5, 0 unfinished; 0 pageerror (one must-refuse 400 line, R1) | PASS |
| E-92 | 2.1 | Staff in parallel | Tutor and admin attach 3 each at once | tutor + admin parallel: rows 5; refusals too_many_files; T10 deleted | PASS |
| E-93 | 2.6 | Hand-in race | A submit racing with uploads never leaves a file registered after hand-in | 5 race trials: submitted, no file after submitted_at, late registers already_submitted (leftover unregistered recorded, non-bug 3); XA–XD restored afterwards (profiles 6, guardians 2) | PASS |

#### Phase 10 — UI at phone and desktop sizes (D)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-94 | 2.15, 2.12 | Layout | New screens at 360, 375 and 1280, light and dark | 66 captures (11 screens × 360/375/1280 × light/dark): overflow 0, 1 h1, 0 console errors, controls in the viewport on every one; 33 dark captures rgb(11, 18, 32); screenshots in evidence/round2 (S2) | PASS |

#### Phase 11 — production build (P)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-95 | Smoke | Page sweep | Every sitemap URL at 375 and 1280 | 14 sitemap URLs × 375/1280 = 28 loads all clean (200, overflow 0, 1 h1, robots 0, 0 console errors) with the accepted Vercel Analytics stand-in | PASS |
| E-96 | Regr. | 404 / robots | One robots meta (BUG-1) | 404 page: 1 robots meta, status 404; /subscribed 1 | PASS |
| E-97 | B17 | Privacy | Uploaded-work sentence in the built page | uploaded-work sentences 1 and 1; item 3 sentences present; privacy.test 7 passed (S3) | PASS |
| E-98 | 2.11 | Headers and CSP | Portal pages stay private; hosted uploads are allowed by the CSP | portal pages 200 with CSP, X-Robots-Tag noindex, nofollow, Cache-Control no-store; connect-src has the hosted Supabase origin; form-action 'self' | PASS |

#### Phase 12 — regression and close-out (D running)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-99 | 3.1, 3.3 (regr.) | Item 3 paper return | Item 3 E-20/E-21 still pass | paper mock returned in the UI: outbox 2 pending → worker sent 2; Mailpit 1/1/0/0; subjects exact; no 42 / feedback; 0 console errors | PASS |
| E-100 | 3.4 (regr.) | Item 3 link round trip | Item 3 E-22 still passes | signed-out links → /portal/login?next= → exact pages with title + mark; wrong roles no data; 0 console errors; X2 restored, cron t | PASS |
| E-101 | Regr. (item 3 E-110) | Wrong roles, strict | Family pages refuse wrong roles without refused calls, incl. the file hand-in | strict wrong-role legs ×4: access message, 0 refused RPCs, 0 Storage calls, 0 console errors; right roles ×2: all 2xx, 0 console errors | PASS |
| E-102 | Regr. | Online and paper as before | Existing assignments still work | student WORD/PATT/FRACP; FRACQ answer kept, home chip "1 of 5 answered"; parent PATT/PERS; tutor paper marking (Isla 30, reset); online page; online and paper publish texts and deletes via the function; 0 console errors | PASS |
| E-103 | Smoke | Sign-in | Every seeded role signs in; inactive refused | 5 roles land on their homes and survive reload; inactive refused, no session; 0 console errors | PASS |
| E-104 | Regr. | E2E | Full E2E suite, then hygiene | E2E @ 488dde1: 9 passed (1.9 min); hygiene posts/enquiries/profiles e2e-% 0, e2e-item2 assignments 0 | PASS |
| E-105 | DoD | Final check | DB and function suites once more after all fixtures | db:test 14 files / 612 tests PASS; pnpm test:functions 209 ok, 0 NOT OK; bucket 0; cron t; service_role grant t | PASS |
| E-106 | Close-out | State | End state equals the start snapshot | snapshot-end equals snapshot-start (no diff); objects 0; files 0; UPLOAD due +5; maths enrolments 3; git status: only the uncommitted TSR, bugs and evidence | PASS |

#### Fix cases (review-5-item-2 and 06-security-item-2; E-107 onwards)

| ID | AC | Area | Case | Actual | Result |
|---|---|---|---|---|---|
| E-107 | 2.5 / review-5 #1 (`1a62f44`) | Transparent PNG | A transparent picture is stored on white, not black (phase 6, after E-58) | clear.png → clear.jpg image/jpeg; corner and centre 255,255,255 | PASS |
| E-108 | 2.11 / review-5 #2 (`7ff4736`) | Error per operation | Download of a vanished file; Remove refused after hand-in (phase 5, after E-50) | (a) notFound text after the object vanished; (b) notAllowed after an API hand-in, object stays; 0 console errors | PASS |
| E-109 | 2.14 / review-5 #3 (`a8add27`) | Delete warning | The delete dialog says files go too (phase 9, with E-81) | (all 3 legs) file hand-in, online draft, paper draft delete dialog text exact | PASS |
| E-110 | 2.6 / review-5 #4 (`7a90c98`) | Hand in while uploading | File hand-in and online work (phase 7, after E-63) | (1) file hand-in and (2) online FRACQ: Hand in disabled during the upload, enabled after, objects = rows, unregistered 0; 0 console errors | PASS |
| E-111 | 2.14 / review-5 #5 (`58267fd`) | Delete order | A refused delete never touches Storage (phase 9, after E-82) | refused callers left objects unchanged; serviceClient() after the if (!deleted.data) check; ADR-0003 "the list runs after a successful delete" | PASS |
| E-112 | 2.12 / security S1(a) (`54e65d1`) | Unsafe names (API) | The database refuses control, bidi and slash characters (phase 3, after E-20) | (run after E-85, before the XA–XD restore; independent) 8 unsafe names invalid_input; 2 allowed names OK; staff RLO invalid_input; cleaned | PASS |
| E-113 | 2.12 / security S1(a) | Unsafe names (browser) | Refused before upload (phase 5, after E-49) | unsafeName for RLO and backslash names, student and tutor; 0 POSTs; 0 console errors | PASS |
| E-114 | 2.12 / security S1(b) (`7ff4736`) | Download name by stored type | The download's extension matches what's inside (phase 9, after E-86) | answers.exe→answers.pdf, report→report.pdf, scan.pdf(png)→scan.png, essay.pdf(docx)→essay.docx in suggestedFilename, download= and Content-Disposition, student and tutor; 0 console errors | PASS |
| E-115 | 2.14 / security S5 (`7ff4736`) | Function logs | No paths in the logs (phase 9, after E-83) | 0 path matches in the edge logs since E-81; only console.error (leftover line index.ts:58, "assignment-files failed" index.ts:91); no console.log | PASS |
| E-116 | 2.11 / security S6 (`7ff4736`) | No caching | Files are stored uncached (phase 5, after E-42) | cacheControl max-age=0 on all 3 app uploads; no max-age=3600 on the download; 0 console errors | PASS |
| E-117 | 2.14 / 03 §2.4 (`b005750`) | Removed student, unregistered file | E-85 extended (phase 9, inside E-85) | after XR: student_remove_file FX not_found; del UX 200/0; unchanged; after restore both UI removals work; 0 console errors | PASS |
| E-118 | 2.4 / 0-byte (`e178b17`) | Empty files | Empty PDF and JPEG refused before upload; API refuses too (phase 5, after E-47) | empty.pdf/empty.jpg empty message, 0 POSTs; API :0 → file_empty; cleaned | PASS |
| E-119 | B17 / security S3 (`2dcb3e1`) | Privacy wording | The updated sentences are in the built page (phase 11, with E-97) | new sentences 1, 1, 1; old "photos or PDFs of their work" 0; privacy.test passes | PASS |
| E-120 | 2.6 / R2-4 (`562b4cb`) | Hand in during a removal | Hand in is held while a file removal runs (phase 7, after E-110) | in-page sampling: disabled through the removal (24 samples; DELETE back ~4067 ms), enabled after (14 samples); rows 1 = objects 1; unregistered 0; 0 app console errors | PASS |
| E-121 | 2.12 / R2-6 (`2613ec1`) | Download names with dots | Only a real extension is swapped (phase 9, after E-114) | "Chapter 3.2 notes.docx" and "report.pdf" in all three places; 0 console errors | PASS |
| E-122 | 2.14 / R2-1 (`e256333`) | Failed list after delete | A failed clean-up after a successful delete is a 200 with -1, logged without paths (phase 1, with E-05/E-06) | script failed-list checks ok (200, {0, -1}, row deleted); edge log "assignment-files: objects left -1 99f6455c-… unknown 42501"; 0 path matches; service_role grant t; bucket 0 | PASS |
| E-123 | 2.1, 2.3 / BUG-12 (`a318c40`) | Remove in the same visit | A file removed without reloading leaves no row (phase 7, after E-120) | BUG-12 FIXED: student card after removing essay.docx without reload: only worksheet.pdf (Download + Remove), no essay.docx row; rows 1 = objects 1, unregistered 0; tutor Attachments card (temp T16): same, rows 1 = objects 1; 0 console errors and 0 pageerror on both legs; T16 deleted | PASS |
