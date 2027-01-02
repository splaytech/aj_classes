# 06b — Security review: item 2 (homework file uploads)

> **Stage:** 6b (Security) · **Date:** 2026-10-26 · **Branch:** `feature/homework-file-uploads` · **Scope:** `develop...feature/homework-file-uploads` (55 files), read against 02 item 2, ADR-0003, 03 §2 and §6, and 05-dev-notes-item-2.
> **Method:** code read only. No stack runs, no hosted access, `.env.deploy` not opened. Live evidence comes from the Developer's pgTAP (142 assertions) and the real Storage API script. One upstream check: `supabase/storage` `renderer.ts` encodes the download name, so no header injection, and sends no `X-Content-Type-Options`.
> Recorded by the team lead from the Security hand-back (the role has no write access).

**Verdict: APPROVED.** No blocking findings. Fix S1, S5 and S6 in the bug loop. S3 is wording for B17. S4 and S6 also add runbook checks.

## Threat table (summary)
| # | Threat | Control | Result |
|---|---|---|---|
| T1 | Anon read/write | Storage policies `to authenticated` only; bucket private; no anon policy | Holds |
| T2–T4 | A student writing to another's folder or to attachments; a parent uploading; another tutor, or an aal1 admin, attaching | `can_upload_assignment_object` (path student = `my_student_id()`, visible, online, open status); `can_manage_assignment` (`teaches_class` / aal2 admin) | Holds (pgTAP) |
| T5 | Path traversal or spoofed ids | One anchored regex (lower-case UUIDs, fixed folders, 5 extensions, `$`); register RPCs match the path to their arguments | Holds |
| T6 | Registering someone else's object | `owner_id = auth.uid()` plus a path/student match | Holds |
| T7–T9 | Staff seeing work in progress; a parent seeing another child, drafts or unfinished uploads; a classmate or removed student | Shared `can_read_assignment_file`; staff only see `submitted`/`returned`; `is_my_child`; enrolment and active checks | Holds (pgTAP) |
| T10 | IDOR via the family JSON path | Signed URLs go through the storage SELECT policy | Holds |
| T11–T12 | Changing work after hand-in; removing someone else's file | No UPDATE policy; delete only unregistered objects in an open folder; remove RPCs lock and check status and owner | Holds |
| T13 | More than 5 files or 20 MB | Hard cap in `register_assignment_file` under `FOR UPDATE`; soft cap in the INSERT policy | Registered files hold; stored bytes, see S4 |
| T14 | MIME spoofing | Bucket `allowed_mime_types`, `check_work_file`, table CHECK; `Content-Disposition: attachment`; served from `*.supabase.co` | Holds; residual risk in S2 |
| T15 | Stored XSS in file names | React text only; storage keys are `{uuid}.{ext}` | Holds |
| T16 | Name trickery (bidi, wrong extension) | Only trim and a length check | **S1** |
| T17 | Edge function misuse | `verify_jwt`, `requireSignedIn`; caller's RLS gates the select and delete; service key only lists and removes `{uuid}/` after a successful delete; CORS allow-list; fixed error codes | Holds |
| T18 | `assignment_storage_objects` exposed | `service_role` only | Holds |
| T19 | Recreated family functions | `security definer`, `search_path = ''`; new output follows the existing visibility rules; grants given again | Holds |
| T20 | EXIF/GPS | Photos re-encoded to JPEG | Holds for photos; PDF/DOCX see S3 |
| T21 | Long-lived links | 60 s, created on click, never put in the DOM | Holds; see S6 |
| T22–T23 | Secrets; new dependencies | None | Holds |
| T24 | Malware | No scanning | Accepted, R1 |

## Findings
1. **S1 (non-blocking, fix now).** The download name can carry any extension and bidi or control characters (`…assignment_files.sql:402,430-432`, `work-files.ts:73-79`, `assignment-files.service.ts:180`). A malicious student calling the API directly can register `answers.html`/`.exe`, or an RLO name such as `answers‮fdp.exe`.
   - Fix (a): `register_assignment_file` refuses C0/C1 controls, bidi controls (U+200E–200F, U+202A–202E, U+2066–2069), `/` and `\` with `invalid_input`.
   - Fix (b): the download name becomes the base name plus `fileExtension(mimeType)`.
   - Tests: unit (an `.exe` name downloads as `.pdf`) and pgTAP (an RLO name is refused).
2. **S2 (non-blocking, partly fixed by S1).** Content is never checked, and `download=` can be stripped from a signed URL. This is contained because:
   - the served type is allow-listed, and browsers don't sniff `image/*` or PDF into HTML;
   - files render on `*.supabase.co`, which holds no app session;
   - links last 60 s and go only to authorised readers;
   - Office treats downloaded files as untrusted.
   - Later: never render previews in the app origin, and never proxy these files through it.
3. **S3 (B17 wording).** `content.constants.ts:405` overstates in four places:
   - (a) Word documents and tutor attachments aren't mentioned.
   - (b) PDFs and DOCX are stored as they are, with author metadata and any embedded EXIF.
   - (c) Orphans can outlive an assignment delete (failed removal, a direct REST delete, a deleted student) until the Later sweep.
   - (d) Delivery goes through Supabase's CDN.
   - Suggested text: "Students can upload photos, PDFs or Word documents of their work, and tutors can attach worksheets. … Photos are shrunk in the browser before upload, which also removes location data; PDFs and Word documents are stored as they are, including any details saved inside them, such as the author's name. Files are stored privately with Supabase (Sydney) and are deleted when the assignment is deleted." Add "any copies left over are cleared out periodically" only once the sweep exists.
4. **S4 (known limit, runbook).** Parallel uploads pass the soft cap. Only 5 register, but every byte is stored, and the extras are locked in place after hand-in.
   - Now: add a go-live §7a box to check Storage usage weekly, and keep the Pro spend cap on.
   - Later: the orphan sweep, built first among the Later items (unregistered objects older than 1 day, folders with no assignment row, log `owner_id` counts).
   - Optional: a `BEFORE INSERT` advisory-lock trigger, once hosted storage-api cleanup is understood.
5. **S5 (non-blocking, fix now).** `remove.ts:17-24` swallows the error, and `index.ts:51-53` logs only a count. Fix: log `assignmentId` and the last error's `name`/`statusCode` with the count. Never log paths.
6. **S6 (non-blocking, fix now).** No `cacheControl` is set, so supabase-js defaults to `max-age=3600`, and a student's photo stays in a shared computer's cache. Fix: upload with `cacheControl: '0'`. Check on hosted that a signed download has a short or zero `Cache-Control`.
7. **S7 (info).** None of these needs action:
   - An aal2 admin can upload to an assignment folder that doesn't exist; the sweep covers it.
   - TUS and S3 uploads go through the same RLS.
   - A MIME type with parameters fails closed.
   - The path extension isn't tied to the declared type, which is harmless.
   - A register racing a delete only affects the student's own unfinished hand-in.

## Residual risks Saurabh accepts for v1
1. **R1 — no virus or content scan.** Accepted because uploaders are invited, named accounts; few people can read each file; files are download-only from another origin; only 5 types are allowed; and readers treat downloads as untrusted. Condition: tutors never "Enable editing/content" on student files. Revisit before files go beyond the class.
2. **R2 — unregistered bytes have no hard cap** until the sweep. Bounded by the Pro spend cap plus the weekly usage check.
3. **R3 — orphans stay** until the Later sweep. They're invisible to every role, but they are still stored copies.
4. **R4 — document metadata passes through.** Covered by honest Privacy wording.
5. **R5 — a signed URL can be reused** (and shown inline) for 60 s by whoever holds it.
6. **R6 — staging and prod share one bucket.** Test only with the fake family, and delete test assignments through the app.

## Release gates
- **Before merge:** none blocking.
- **In the bug loop:** S1, S5 and S6, then the Tester re-runs `db:test` and `test:functions`.
- **Before telling families:**
  - B17 approves the S3 wording.
  - Go-live §7a gets a weekly Storage usage box (S4) and a hosted signed-download header check (S6).
- **Later:** the orphan sweep, and a content-scan review if the audience widens.
