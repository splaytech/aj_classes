# 06 — Test plan: item 2 (Homework file uploads)

> **Stage:** 6a of /deliver (Tester) · **Date:** 26 Oct 2026 · **Branch:** `feature/homework-file-uploads` (held)
> **Input:** [01-requirement.md](01-requirement.md) item 2 (AC-2.1 to AC-2.16), [03-design.md](03-design.md)
> §2 (incl. §2.4 visibility table and §2.10), [04-plan.md](04-plan.md) §2 (rules 1–4), §5 and §6.2,
> [05-dev-notes-item-2.md](05-dev-notes-item-2.md) (D1–D12, §6 "Not verified"),
> [06-test-plan-item-3.md](06-test-plan-item-3.md) and [TSR-item-3.md](TSR-item-3.md) (format, helpers),
> `~/second-brain/Projects/AJClasses/_agents/tester.md`.
> **Next:** `/test-and-ship docs/delivery/2026-10-25-pending-requirements/06-test-plan-item-2.md`,
> **steps 0–5.1 only** (04 §2 rule 1). It freezes this list and runs it. IDs are stable: add new
> cases at the end, never renumber. TSR verdict at 100%: `APPROVED (auto), held for B3`.

**Build under test:** the `feature/homework-file-uploads` HEAD at freeze time. It must descend from
the Developer's last item 2 commit **`2cf8598`** and from the last fix commit for
`review-5-item-2.md` (rounds 1 and 2) and `06-security-item-2.md`, **`FIX=2613ec1`**.
`git merge-base --is-ancestor 2cf8598 HEAD` and the same for `2613ec1` must exit 0, or the run
doesn't start. Record both SHAs in the TSR. The TSR header lists the fix commits
`1a62f44`..`a36e1bb` (`1a62f44`, `7ff4736`, `a8add27`, `7a90c98`, `58267fd`, `54e65d1`,
`f4519b4`, `2dcb3e1`, `80392eb`, `b005750`, `e178b17`, `a36e1bb`) and the round 2 commits
`e256333`, `b7b2fbb`, `562b4cb`, `2613ec1` (05 §9; `6aa1715` records them). Cases E-107 to E-122
test those fixes. Frozen at **122 cases** on `6aa1715`.
**Round 2 build: `4817dc7`** (gate-bug fixes `53a08e7` BUG-10/BUG-11, `a318c40` BUG-12; go-live CORS box `4359a0e`); `4817dc7` must descend from `2613ec1`. Round 2 runs all **123 cases** (E-123 added for BUG-12). If the code re-review adds more fix commits, move `FIX` to the newest one before the
run. From now on, edits to this plan go in their own `docs(delivery)` commit (review-6a #16).

**Changes at freeze** (review-6a-item-2.md, CHANGES_REQUESTED; rulings (a)–(c); no further
review round):
1. Header: `FIX=a36e1bb`, fix commit list, this list (#16).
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
18. E-107 to E-119 added (review-6a table); §3 total **119** and the AC coverage line updated (#8).
19. Freeze (coordinator, round 2): `FIX=2613ec1` and the round 2 commits in the header; E-05's minimum counts raised to 05 §9's (55 / 471, 14 / 612, 209, assignment-files 40).
20. E-110: the online-work leg now **expects** Hand in disabled during an upload (`562b4cb`, R2-5).
21. E-120 (R2-4, Hand in held during a removal), E-121 (R2-6, download names), E-122 (R2-1, failed list after delete) added; §3 total **122**.
22. Round 2 (team lead ruling R3): E-123 added for BUG-12; header build `4817dc7`; §3 total **123**. No existing case changed.

**Hard rules for this run.**
1. **Local stack only:** API `127.0.0.1:55321`, DB `:55322` (through `docker exec`), Studio
   `:55323`, Mailpit `:55324`, dev server `localhost:5173` (strict port). E-01 to E-04 enforce
   this before anything else runs. If any of them fails, **stop the run**.
2. **The hosted project `unzjnxctkyahtmrkinyr` is never read or written.** No `supabase link`,
   `db push`, `config push`, `functions deploy`, `secrets set|unset|list`, nothing with
   `--linked` or `--project-ref`.
3. **`supabase/.env.deploy` is never read**: not opened, `cat`-ed, sourced or grepped.
4. **`deploy.sh` runs only as a sandboxed copy in `$SCR` with fake `supabase` and `curl`** on
   `PATH` under `env -i` (E-10). Never from the repo path. **Never a real deploy.**
5. **No real Resend key.** Mailpit is the only email transport. Env checks print variable *names*
   or `SET`/`unset` only, never values. The local service key (used by `reset_work` and E-83) is
   read from `supabase status -o env` inside the helper and is never printed.
6. **Item 2 is held.** No checkout of `develop`, no merge, no push (04 §2 rules 1–2), unless
   Saurabh says yes to Q4 (push the branch only).

---

## 0. For Saurabh (ask before the gate)

The gate counts BLOCKED as not passed, so the team lead asks these **before** the run starts.
None needs his account, money or a hosted change.

| # | Case | What only Saurabh can do | If he doesn't |
|---|---|---|---|
| S1 | E-59 | Optional: AirDrop three real 12 MP phone photos into `$SCR/real/` (ruling a). **Not a gate item** | E-59 runs on the synthetic photos `[ASSUMPTION]` and gets PASS or FAIL, never N/A. Real photos stay a release check (§4 #1) |
| S2 | E-94, E-55 | Judge the look of the screenshots in `$EVD` (readability, colours, dark mode) | Not a gate item: measurable parts (overflow, `h1`, console, controls in view) decide pass/fail, as in item 3 |
| S3 | E-97, E-119 | Approve the Privacy wording for uploaded work (B17 / Q7) | Not a Tester pass/fail; the TSR lists it as pending for him |
| S4 | E-62 | Wording question (review-6a #17): after hand-in, Remove in a stale tab shows `alreadySubmitted`, "This work has already been submitted, so answers can’t change.", which talks about answers on a file hand-in | Not a gate item: the TSR records it for him |

Release-only checks (phone camera picker, a real iPhone HEIC on Safari, hosted bucket and
policies) stay in 04 §6.2 release step 5. They are not gate cases (§4).

---

## 1. Set-up (once per terminal, before any build)

```bash
cd ~/dev/work/aj_classes
pnpm db:status                                   # stack already running (05 §7); else pnpm db:start
eval "$(supabase status -o env | grep -E '^(API_URL|PUBLISHABLE_KEY)=')"
export VITE_SUPABASE_URL=$API_URL                # must be http://127.0.0.1:55321 (E-01)
export VITE_SUPABASE_PUBLISHABLE_KEY=$PUBLISHABLE_KEY
export KEY=$VITE_SUPABASE_PUBLISHABLE_KEY
export SCR=/private/tmp/claude-501/-Users-sjain-dev-work-aj-classes/f3122f43-e1db-48f8-8b25-a31385abb4a2/scratchpad/i2
export EVD=$PWD/docs/test-reports/<run date>-feature-homework-file-uploads/evidence
mkdir -p "$EVD" "$SCR/dl" "$SCR/real"
alias q='docker exec supabase_db_aj_classes psql -U postgres -At -c'
qf() { docker exec -i supabase_db_aj_classes psql -U postgres -At -v ON_ERROR_STOP=1 < "$1"; }
MP=http://127.0.0.1:55324
mp_to()    { curl -s "$MP/api/v1/search?query=to:$1" | jq '.messages | length'; }
mp_total() { curl -s "$MP/api/v1/messages" | jq .total; }
WORKER() { curl -s -o "${2:-$SCR/worker.json}" -w '%{http_code}' -X POST "$VITE_SUPABASE_URL/functions/v1/notifications" \
  -H "apikey: $KEY" -H 'Content-Type: application/json' -H "x-notify-secret: ${1-local-notify-secret}" -d '{}'; }
CRON_OFF="select cron.alter_job(jobid, active := false) from cron.job where jobname = 'email-worker-kick'"
CRON_ON="select cron.alter_job(jobid, active := true) from cron.job where jobname = 'email-worker-kick'"
CRON_STATE="select active from cron.job where jobname = 'email-worker-kick'"
ln -sfn ~/dev/work/aj_classes-e2e/node_modules "$SCR/node_modules"   # Playwright, as item 3

# Ids
AARAV=$(q "select id from public.students where full_name='Aarav Demo'")
ISLA=$(q "select id from public.students where full_name='Isla Demo'")
LEO=$(q "select id from public.students where full_name='Leo Demo'")
NOAH=$(q "select id from public.students where full_name='Noah Demo'")
MATHS=$(q "select id from public.classes where name='Selective Entry Maths & Reasoning'")
STU=$(q "select id from public.profiles where email='student@local.test'")
PAR=$(q "select id from public.profiles where email='parent@local.test'")
TUT=$(q "select id from public.profiles where email='tutor@local.test'")
for t in 'Worked solutions: fractions (upload):UPLOAD' 'Fractions practice set 3:FRACP' 'Persuasive writing draft:PERS' \
         'Reasoning mock test 1:MOCK' 'Word problems set 1:WORD' 'Number patterns check:PATT' \
         'Fractions quick quiz:FRACQ' 'Times tables warm-up:TABLES' 'Ratio worksheet:RATIO'; do
  export "${t##*:}=$(q "select id from public.assignments where title='${t%%:*}'")"; done
uuid() { uuidgen | tr A-Z a-z; }

# Storage and file state
objs() { q "select name||' '||(metadata->>'size')||' '||(metadata->>'mimetype')||' '||owner_id from storage.objects where bucket_id='assignment-files' and name like '$1%' order by created_at"; }
nobj() { q "select count(*) from storage.objects where bucket_id='assignment-files' and name like '$1%'"; }
rows() { q "select coalesce(student_id::text,'attach')||' '||file_name||' '||byte_size||' '||mime_type from public.assignment_files where assignment_id='$1' order by created_at"; }
res()  { q "select status||':'||coalesce(mark::text,'-')||':'||coalesce(marked_by::text,'-') from public.assignment_results where assignment_id='$1' and student_id='$2'"; }
ob()   { q "select recipient_role||':'||status from public.email_outbox where assignment_id='$1' order by 1"; }
FN()   { node $SCR/as.mjs "$1" POST /functions/v1/assignment-files "$2"; }

# Clears one assignment's files and work: objects through the Storage API (service key, local),
# then rows, results, answers and outbox rows. ONLY for $UPLOAD, $FRACQ, $TABLES and temp
# assignments (E-02 checks they have no seeded results). Never for $WORD, $PATT or $MOCK.
reset_work() {
  for p in $(q "select name from storage.objects where bucket_id='assignment-files' and name like '$1/%'"); do
    node $SCR/st.mjs service del "$p" > /dev/null; done
  q "delete from public.assignment_files where assignment_id='$1'"
  q "delete from public.assignment_answers where assignment_id='$1'"
  q "delete from public.assignment_results where assignment_id='$1'"
  q "delete from public.email_outbox where assignment_id='$1'"
  echo "objects=$(nobj "$1/") rows=$(q "select count(*) from public.assignment_files where assignment_id='$1'")"
}
```

**`$SCR/as.mjs`** (REST or function call as one role; prints `status body`). Item 3's helper plus
`file:<path>` for a saved token (E-23):

```js
// node $SCR/as.mjs <anon|admin-aal1|admin-aal2|file:<token file>|<email>> <METHOD> <path> [json body]
import { readFileSync } from 'node:fs';
import { api, signIn, adminTwoStepToken } from '/Users/sjain/dev/work/aj_classes/supabase/scripts/local-test-helpers.mjs';
const [who, method, path, body] = process.argv.slice(2);
let token;
if (who.startsWith('file:')) token = readFileSync(who.slice(5), 'utf8').trim();
else if (who.startsWith('admin-aal')) { const t = await adminTwoStepToken(); token = who === 'admin-aal1' ? t.aal1 : t.aal2; }
else if (who !== 'anon') token = (await signIn(who)).access_token;
const r = await api(path, { method, token, body: body ? JSON.parse(body) : undefined, headers: { Prefer: 'return=representation' } });
console.log(r.status, JSON.stringify(r.json));
```

**`$SCR/st.mjs`** (Storage REST as one role, as supabase-js sends it; prints `status body`):

```js
// node $SCR/st.mjs <who> <op> …   who: as as.mjs, plus `service` (local service key, never printed)
//   up <path> <file | :N> <content-type> [upsert]   :N = N bytes starting "%PDF-1.4\n" (:0 = empty)
//   put <path> <file | :N> <content-type>           (replace an existing object)
//   get <path> · pub <path> · sign <path> [seconds] · fetch <signed URL> [download name]
//   list <prefix> · del <path> · move <from> <to> · copy <from> <to> · token <out file>
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { API, signIn, adminTwoStepToken } from '/Users/sjain/dev/work/aj_classes/supabase/scripts/local-test-helpers.mjs';
const env = Object.fromEntries(execSync('supabase status -o env', { cwd: '/Users/sjain/dev/work/aj_classes', encoding: 'utf8' })
  .split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^"|"$/g, '')]));
const [who, op, a, b, c, d] = process.argv.slice(2);
const BUCKET = 'assignment-files', O = `${API}/storage/v1/object`;
let token = null;
if (who === 'service') token = env.SERVICE_ROLE_KEY;
else if (who.startsWith('file:')) token = readFileSync(who.slice(5), 'utf8').trim();
else if (who.startsWith('admin-aal')) { const t = await adminTwoStepToken(); token = who === 'admin-aal1' ? t.aal1 : t.aal2; }
else if (who !== 'anon') token = (await signIn(who)).access_token;
const h = (extra = {}) => ({ apikey: who === 'service' ? env.SERVICE_ROLE_KEY : env.PUBLISHABLE_KEY, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extra });
const bytes = (s) => { if (!s.startsWith(':')) return readFileSync(s); const n = Number(s.slice(1));
  return n < 9 ? Buffer.alloc(n) : Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(n - 9)]); };
const show = async (r) => { const t = await r.text(); console.log(r.status, t.length > 400 ? t.slice(0, 400) + '…' : t); };
const json = (body) => ({ method: 'POST', headers: h({ 'Content-Type': 'application/json' }), body: JSON.stringify(body) });
if (op === 'token') writeFileSync(a, token);
if (op === 'up') await show(await fetch(`${O}/${BUCKET}/${a}`, { method: 'POST', headers: h({ 'Content-Type': c, 'x-upsert': d === 'upsert' ? 'true' : 'false' }), body: bytes(b) }));
if (op === 'put') await show(await fetch(`${O}/${BUCKET}/${a}`, { method: 'PUT', headers: h({ 'Content-Type': c, 'x-upsert': 'true' }), body: bytes(b) }));
if (op === 'get' || op === 'pub') { const r = await fetch(`${O}/${op === 'get' ? 'authenticated' : 'public'}/${BUCKET}/${a}`, { headers: h() });
  console.log(r.status, r.headers.get('content-type'), r.headers.get('content-length')); }
if (op === 'sign') { const r = await fetch(`${O}/sign/${BUCKET}/${a}`, json({ expiresIn: Number(b ?? 60) })); const t = await r.json().catch(() => ({}));
  const tok = new URL(t.signedURL ?? '/x', API).searchParams.get('token'); const cl = tok ? JSON.parse(Buffer.from(tok.split('.')[1], 'base64url')) : {};
  console.log(r.status, t.signedURL ? `${API}/storage/v1${t.signedURL}` : JSON.stringify(t), 'life', cl.exp - cl.iat); }
if (op === 'fetch') { const r = await fetch(a + (b ? `&download=${encodeURIComponent(b)}` : ''));
  console.log(r.status, '|', r.headers.get('content-type'), '|', r.headers.get('content-disposition'), '|', r.headers.get('x-content-type-options')); }
if (op === 'list') { const r = await fetch(`${API}/storage/v1/object/list/${BUCKET}`, json({ prefix: a, limit: 100 })); const t = await r.json();
  console.log(r.status, Array.isArray(t) ? t.map((x) => x.name).join(',') || '[]' : JSON.stringify(t)); }
if (op === 'del') await show(await fetch(`${O}/${BUCKET}`, { method: 'DELETE', headers: h({ 'Content-Type': 'application/json' }), body: JSON.stringify({ prefixes: [a] }) }));
if (op === 'move' || op === 'copy') await show(await fetch(`${O}/${op}`, json({ bucketId: BUCKET, sourceKey: a, destinationKey: b })));
```

`st.mjs … up` returns HTTP **400** with the real reason in the body's `statusCode` (`"403"`
policy, `"413"` size, `"415"` type): storage-api's convention, 03 §2.6. Every "refused" below
means that, unless a case says otherwise. Storage `del` of something the policy hides answers
**200 `[]`** (nothing removed), not an error.

Register helper (the app's second step, as the role): `node $SCR/as.mjs <who> POST
/rest/v1/rpc/student_register_file '{"target_assignment":"…","object_path":"…","display_name":"…"}'`
(and `staff_register_attachment`, `student_remove_file`, `staff_remove_attachment`,
`student_submit`, `student_assignment` `{"target":…}`, `parent_child_assignment`
`{"target_student":…,"target_assignment":…}`).

**Servers** (names used in the **Mode** column):

| Name | What | Start |
|---|---|---|
| **DB** | Local Supabase (`:55321` API, `:55322` DB, `:55323` Studio, `:55324` Mailpit), edge runtime serving `assignment-files` and `notifications` | Already running (05 §7) |
| **API** | Calls through `as.mjs` / `st.mjs` / `curl` as a real signed-in role (no browser) | DB |
| **SQL** | `q` / `qf` as `postgres` (state checks and fixtures only, never to prove a permission) | DB |
| **D** | Dev server `http://localhost:5173` | `pnpm dev --port 5173 --strictPort`, `VITE_LEAD_CAPTURE=on` in `apps/web/.env.development.local` |
| **P** | Production build on the Vercel mirror `http://localhost:4173` | As item 1 §1: `VITE_APP_ENV=production pnpm build`, then from `apps/web`: `pnpm exec serve --config "$SCR/serve-like-vercel.json" -l 4173 --no-clipboard` (mirror config made with item 1's `jq` line) |
| **F** | Fake CLI sandbox for `deploy.sh` (no stack needed) | E-10 |
| **Repo** | Commands on the checkout only | — |

**Browser measurements** use throwaway Playwright scripts in `$SCR` (Chromium, through the E2E
repo's `@playwright/test`; `createRequire('/Users/sjain/dev/work/aj_classes-e2e/package.json')`).
- **"0 console errors"** means 0 `console.error` messages **plus** 0 `pageerror` events, counted
  on **every leg** of a case (each page, each role, each viewport), with the console cleared
  before each page. It is read strictly: one error on one leg fails the case.
- **"0 refused RPCs"** means 0 responses with status ≥ 400 to `/rest/v1/rpc/` on that leg.
- **"Storage POSTs"** counts requests matching `**/storage/v1/object/assignment-files/**` with
  method POST (uploads). "0 Storage POSTs" proves a refusal happened **before upload**.
- "Overflow" means `document.documentElement.scrollWidth − clientWidth`.
- Dark mode is the portal theme switch on Account → Appearance (not `emulateMedia`).
- Admin sign-in in the browser uses the seed TOTP key through the same `totp()` as
  `local-test-helpers.mjs`.
- Picking files: `locator('input[type=file]').setInputFiles(…)`. A file with an **empty type** is
  made in the page: `new File([bytes], 'essay.docx', { type: '' })` put into a `DataTransfer`, set
  on the input, then a `change` event. Confirm `input.files[0].type === ''` before relying on it.

**Fixture files** (`$SCR/files`, made by `$SCR/tools/make-photos.mjs`, already written and
sanity-run on 26 Oct; `[ASSUMPTION]` synthetic, no real phone photos exist):

```bash
node $SCR/tools/make-photos.mjs $SCR/files          # needs ffmpeg + sips; prints "done"
node $SCR/tools/probe-bitmap.mjs $SCR/files/photo-rotated.jpg   # Chromium size, EXIF rotation applied
node $SCR/tools/shrink-probe.mjs $SCR/files/photo-1.jpg         # what the app's 2000 px / JPEG 0.8 gives
# Documents and odd files (bytes only matter for size; Storage trusts the sent type):
cd $SCR/files && printf '%%PDF-1.4\n%%%%EOF\n' > worksheet.pdf && cp worksheet.pdf 'Aarav’s working – Q1 ✓.pdf'
cp worksheet.pdf '<img src=x onerror=alert(1)>.pdf'; cp worksheet.pdf "$(printf 'L%.0s' {1..246}).pdf"
head -c 2048 /dev/urandom > essay.docx; head -c 2048 /dev/urandom > old.doc
echo hi > notes.txt; echo '<script>alert(1)</script>' > page.html; echo '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>' > logo.svg
head -c 1024 /dev/urandom > tool.exe; head -c 1024 /dev/urandom > work.zip; : > empty.pdf
echo 'not a picture' > broken.jpg; cp IMG_4021.heic IMG_4022.HEIC
ffmpeg -v error -y -f lavfi -i testsrc2=s=400x300:d=1 -frames:v 1 anim.gif
for n in 10485760 10485761 9961472 1572864 11534336; do node -e "const n=$n;process.stdout.write(Buffer.concat([Buffer.from('%PDF-1.4\n'),Buffer.alloc(n-9)]))" > pdf-$n.pdf; done
node -e "process.stdout.write(Buffer.alloc(11534336))" > big.docx
# Fix cases (E-107, E-114, E-118):
ffmpeg -v error -y -f lavfi -i 'color=c=black@0.0:s=800x600:d=1,format=rgba' -frames:v 1 clear.png
: > empty.jpg; cp worksheet.pdf answers.exe; cp worksheet.pdf report; cp scan.png scan.pdf; cp essay.docx essay.pdf
```

Names with control or bidi characters (E-113) can't be made safely as files on disk. Pass them to
`setInputFiles` as `{ name: 'answers‮gnp.pdf', mimeType: 'application/pdf', buffer }` and
`{ name: 'a\\b.pdf', … }`.

| File | What it is | Measured 26 Oct (Chromium 2000 px, JPEG 0.8) |
|---|---|---|
| `photo-1.jpg` | 4000 × 3000, 4.9 MB, EXIF block with **GPS** (37.8136 S, 144.9631 E), Orientation 1 | 2000 × 1500, 478 KB |
| `photo-2.jpg` | 4000 × 3000, 5.5 MB | 2000 × 1500, 551 KB |
| `photo-3.jpg` | 3000 × 4000 portrait, 4.9 MB | 1500 × 2000, 483 KB |
| `photo-rotated.jpg` | 4000 × 3000 pixels, EXIF **Orientation 6** + GPS (camera held upright) | 1500 × 2000 (rotation applied) |
| `noise-4000.jpg` / `noise-2000.jpg` | full-colour random noise, the worst case for JPEG size | 1.36 MB / 1.74 MB |
| `small.jpg` | 1200 × 900 | 1200 × 900 (not enlarged), 310 KB |
| `scan.png` | 4000 × 3000 PNG | 2000 × 1500 JPEG, 134 KB |
| `IMG_4021.heic` | HEIC from `photo-1` (`sips`) | undecodable in Chromium |
| `photo.webp` | made in the page at run time (`canvas.toBlob(…, 'image/webp')` from `photo-2`), because this Mac's ffmpeg and `sips` can't write WebP | — |

`noise-max.jpg` and `noise-rgb.jpg` in that folder are leftovers from tuning the generator; unused.

**Known non-bugs for this run** (don't raise):
1. At 360 px the portal's "DEV" badge overlaps the start of the signed-in name ("…rav Demo"). It's
   on every portal page and only in dev builds (05 §3).
2. **Soft upload cap.** Parallel uploads can all get past Storage's 5-object check (the Developer
   saw 6 of 6); the register RPCs cap registered files at 5. The extras are unregistered objects,
   listed to the student as "Upload didn't finish" with Remove (03 §2.2 step 8, §6). Expected in
   E-90, not a bug.
3. Unregistered objects left after a hand-in (the student can no longer remove them) stay stored,
   hidden from tutors and parents, until the assignment is deleted. The orphan sweep is on the
   Later list (03 §6).
4. `admin@` is the English class's tutor, so **without** two-step (aal1) they can still manage
   English assignments and their attachments (the existing `teaches_class` rule). On the maths
   class aal1 gets nothing. Not an item 2 change.
5. Admins and tutors **don't** see a student's files while the work is Not started / In progress,
   even though admins "see all" (AC-2.7 overrides: drafts are private to the child).
6. Families get `[]` from `GET /rest/v1/assignment_files`: the table is staff-only; families read
   files through `student_assignment` / `parent_child_assignment` (03 §2.2 step 6, D11).
7. Chrome can't decode HEIC, so `.heic` is refused with the `heicUnsupported` message (AC-2.15
   `[ASSUMPTION]` branch). Safari and a real iPhone are the hosted release check.
8. Storage refusals are HTTP 400 with `"403"`/`"413"`/`"415"` in the body (see `st.mjs` note).
9. The portal can't be driven on **P** locally: the production CSP's `connect-src` names only the
   hosted Supabase origin, so the browser blocks calls to `127.0.0.1:55321`. All portal file flows
   run on **D**; P is used for the public sweep, bundle and headers.
10. Staff screens use `RESULT_STATUS_LABELS`; family screens use family wording ("Not started",
    "Waiting for marking"). On purpose.
11. Item 3 carry-overs: every `db reset` queues 2 seed emails (already `sent`); email links start
    `http://localhost:5173`; the parent email says "Hi Local,".
12. Hot reload logs `[react-router:hmr] No module update found` after source edits. Clear the
    console first.
13. D12: for a moment after "Handed in!", the form is still on screen. A file added in that moment
    is refused by the database (`already_submitted`). E-63 tests a different thing: Hand in is held
    back while a file is **already uploading** (`7a90c98`).
14. "Still over 2 MB after shrinking" can't be produced by a real image in Chromium: the worst
    case measured 1.74 MB at 2000 px and quality 0.8. That browser message is covered by the
    unit tests (mocked) and the server rule by the API (E-48).
15. **Link lifetime is the caller's choice** (ruling b). Storage lets anyone who can already read a
    file ask for a longer signed-link lifetime (E-88). AC-2.11 is met by the app asking for 60 s
    (E-86). Security finding R5 is accepted by the team lead.

**Seed-data order and fixtures.** Each fixture is applied only right before the case that needs
it and restored right after, so earlier cases run on the seed as 05 §7 left it. E-02 takes a
snapshot; E-106 compares the end state against it.

| Fixture | What | Applied right before | Restored by |
|---|---|---|---|
| XA | Isla's student account `e2e-item2-isla@local.test`: as `admin@` on `/portal/admin/students/$ISLA` record consent, invite, finish `/portal/join` from the Mailpit link (password `local-password-123`) | E-12 | E-93 last step: delete the 4 XA–XD users (`q "delete from auth.users where email like 'e2e-item2-%@local.test'"`); `q "update public.students set profile_id=null, consent_recorded_at=null, consent_recorded_by=null, consent_source=null where id in ('$ISLA','$LEO')"`; profile and guardian counts equal the snapshot |
| XB | Isla's parent `e2e-item2-islap@local.test` (admin invites as Isla's parent, join finished) | E-12 | E-93 (as XA) |
| XC | Second tutor `e2e-item2-tutor2@local.test` (Admin → Staff, invite as tutor, join finished). Teaches **no** class: the seed has no second active tutor (D10), and reassigning a class would change item 3's data | E-12 | E-93 (as XA) |
| XD | Invited, unfinished: admin records consent for Leo and invites `e2e-item2-leo@local.test`; open the Mailpit link and set the password, **never finish join** (tester addendum) | E-12 | E-93 (as XA) |
| XS | Work state on `$UPLOAD` and attachments (E-13 table) | E-13 | E-30: `reset_work $UPLOAD`; remove D1 and E1 through `staff_remove_attachment` + `st.mjs service del`; `nobj ''` = 0 |
| XT | Temp assignments `e2e-item2-…` created by a case | that case | the same case, deleted **through the edge function** (`FN tutor@local.test '{"action":"delete-assignment","assignmentId":"…"}'` or the UI), which also proves AC-2.14 |
| XL | `$UPLOAD` due yesterday: `q "update public.assignments set due_on=current_date-1 where id='$UPLOAD'"` | E-65 | E-65 last step: `due_on=current_date+5`; `reset_work $UPLOAD` |
| XR | Aarav removed from the maths class (UI), after saving `q "select enrolled_at from public.enrolments where class_id='$MATHS' and student_id='$AARAV'" > $SCR/xr.txt` | E-85 | E-85 last step: re-insert the enrolment with the saved `enrolled_at`; `reset_work` the two assignments it used |
| XU | `student@` deactivated (Admin → Students/Staff UI), token saved first | E-23 | E-23 last step: reactivate in the UI; `student@` signs in again |

Between cases in phases 5–7, **"clean start"** means `reset_work $UPLOAD` and checking it prints
`objects=0 rows=0`.

---

## 2. Cases

Phases run in this order: **0** safety, **1** repo checks, **2** fixture accounts, **3** API
permission matrix, **4** tutor attachments and the file hand-in type, **5** student uploads and
file checks, **6** photos, **7** hand-in, marking, parent view, **8** item 3 cross-check, **9**
delete, links, parallel, removed student, **10** UI sizes, **11** production build, **12**
regression and close-out. Within a phase, run in table order.

### Phase 0 — safety guards (stop the run if any fails)

| ID | AC | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-01 | §0.3, safety | Local only | Build env, E2E env and shell point at the local stack only | 1. `echo $VITE_SUPABASE_URL`; `supabase status -o env \| grep -c '^PUBLISHABLE_KEY="'"$KEY"'"'`. 2. `grep -E '^(SUPABASE_REST_URL\|PG_HOST\|PG_PORT\|WEB_BASE_URL\|MAILPIT_URL)=' ~/dev/work/aj_classes-e2e/.env`; `grep -c 'supabase.co' ~/dev/work/aj_classes-e2e/.env`. 3. `env \| cut -d= -f1 \| grep -xE 'RESEND_API_KEY\|EMAIL_TRANSPORT\|NOTIFY_WORKER_SECRET\|SITE_URL\|SUPABASE_ACCESS_TOKEN\|SUPABASE_DB_PASSWORD\|TURNSTILE_SECRET\|SUPABASE_PROJECT_REF'` (names only). 4. `cat supabase/.temp/project-ref 2>/dev/null \| wc -c` (size only) | 1: exactly `http://127.0.0.1:55321`; `1`. 2: REST `http://127.0.0.1:55321`, `PG_HOST` local, `PG_PORT=55322`, `WEB_BASE_URL=http://localhost:5173`, `MAILPIT_URL=http://127.0.0.1:55324`; `0`. 3: **no output**. 4: recorded (banned commands stay banned either way). **Any failure: stop** | Repo, DB |
| E-02 | §0.3 | Local config, snapshot | Mailpit only; item 2 starts empty; snapshot | 1. `grep -nE '^(EMAIL_TRANSPORT\|SITE_URL) =' supabase/config.toml`; `docker exec supabase_edge_runtime_aj_classes sh -c '[ -z "$RESEND_API_KEY" ] && echo RESEND_API_KEY=unset \|\| echo RESEND_API_KEY=SET'`. 2. `nobj ''`; `q "select count(*) from public.assignment_files"`; `q "select count(*) from public.assignment_results where assignment_id in ('$UPLOAD','$FRACQ','$TABLES')"`; `q "select due_on - current_date from public.assignments where id='$UPLOAD'"`. 3. Snapshot to `$SCR/snapshot-start.txt`: counts of profiles, student_guardians, enrolments, assignments, assignment_results, assignment_answers, posts, email_outbox by status; every Aarav result `title:status`; `q "$CRON_STATE"` | 1: `EMAIL_TRANSPORT = "mailpit"`, `SITE_URL = "http://localhost:5173"`; `RESEND_API_KEY=unset`. 2: **0**, **0**, **0**, **5** (else `pnpm db:reset` per 05 §7 and re-add the local post, then restart). 3: saved; cron `t`. **Any failure in 1: stop** | SQL, DB |
| E-03 | §0.3 | Secrets file | `.env.deploy` untouched and ignored; banned commands absent | `git check-ignore -q supabase/.env.deploy; echo $?` (doesn't open it). At close-out: `grep -nE 'env\.deploy\|db push\|config push\|functions deploy\|secrets (set\|unset\|list)\|--linked\|--project-ref\|supabase link' <TSR command log>` | `0`. No command-log line reads `.env.deploy` or runs a banned command outside the E-10 fake sandbox | Repo |
| E-04 | 04 §2 r1–3 | Held branch | Branch is held; migration sorts last | `git branch --show-current`; `git merge-base --is-ancestor HEAD develop; echo $?`; `git branch -r --contains HEAD \| wc -l`; `ls supabase/migrations \| tail -2` | `feature/homework-file-uploads`; `1` (not in `develop`); `0` remote branches contain it (unless Q4 = push); last file `20261025134709_assignment_files.sql` after item 3's `20261025110100_…` (D1) | Repo |

### Phase 1 — repo checks

| ID | AC | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-05 | 2.16, DoD | Full check | Repo full check | With §1's two exports: `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && VITE_APP_ENV=production pnpm build && pnpm db:test && pnpm test:functions; echo exit=$?` | `exit=0`. Lint 0 problems. `pnpm test` 0 failed, **≥ 55 files / ≥ 471 tests**, listing `work-files.test.ts`, `photo.test.ts`, `FilesCard.test.tsx`, `FileHandInForm.test.tsx`, `assignment-files.service.test.ts`, `family-data.test.ts`, `privacy.test.tsx`. Also `grep -c 'errors.imageTooLarge' apps/web/src/lib/work-files.test.ts` **≥ 2** (ruling c: the browser's "still over 2 MB" message is unit-tested). `db:test` **≥ 14 files / ≥ 612 tests**, `assignment_files.test.sql` and `email_outbox.test.sql` listed. `test:functions` **≥ 209 `ok`**, 0 `NOT OK`, assignment-files **≥ 40** (05 §9 counts). Fewer means a test was dropped: fail. Record counts | DB, Repo |
| E-06 | 2.4, 2.11, 2.14 | Script | Storage script on its own, and it leaves nothing | `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON supabase/scripts/test-assignment-files.mjs; echo exit=$?`; `nobj ''`; `q "select count(*) from public.assignments where title like 'test-files-%'"`; `res $UPLOAD $AARAV` | Every line `ok`; the "(parallel: N of 6 …)" line recorded; `exit=0`; objects **0**; temp assignments **0**; `$UPLOAD` result empty (seed untouched) | DB |
| E-07 | 2.16 | Bundle | Public pages load no MUI or supabase-js | From `apps/web` after the E-05 build: the 03 §1.6 bundle script verbatim | Prints exactly `done`; `$SB` and `$MUI` non-empty | Repo (P build) |
| E-08 | 2.16 | Wording, tests | No TODO/`[TBC` shipped; text from constants; tests co-located | `grep -rc '\[TBC' apps/web/build/client \| grep -v ':0' \| wc -l`; `git diff develop...HEAD -- apps/web/src supabase/functions \| grep -cE '^\+.*TODO'`; `git diff develop...HEAD --name-only \| grep -E '\.test\.(ts\|tsx)$\|\.test\.sql$\|test-assignment-files'` | **0**; **0**; the 8 test files from 03 §2.1 (#2, #6, #19, #21, #23, #25, #27, #48) plus `family-data.test.ts`, `email_outbox.test.sql`, `family-progress.test.ts`, `FileHandInForm.test.tsx` and `assignment-files.service.test.ts`, each next to its source (the `.sql` ones in `supabase/tests/database/`). A missing file is a **FAIL**; record any extra files. Lint (E-05) passing is the "text from constants" proof (the repo's no-magic-strings rule) | Repo |
| E-09 | §0.1 | Scope guard | Only the intended config changed | `git diff develop...HEAD --stat -- supabase/templates apps/web/vercel.json apps/web/serve.railway.json`; `git diff develop...HEAD -- supabase/config.toml \| grep -E '^[+-][^+-]'`; `git diff develop...HEAD -- supabase/scripts/deploy.sh \| grep -E '^[+-][^+-]'` | Empty; only the `[functions.assignment-files] verify_jwt = true` block and its 2 comment lines; only the `FUNCTIONS=(…)` line, with `assignment-files` appended last | Repo |
| E-10 | §0.1 | `deploy.sh` (fakes) | Dry run deploys the new function and nothing else changes | Item 3's phase 5 sandbox exactly (`F=$SCR/deploy`, copy, fakes, `env -i … bash $F/repo/supabase/scripts/deploy.sh --dry-run`). First: `bash -n supabase/scripts/deploy.sh`; `test ! -e $F/repo/supabase/.env.deploy && echo absent`; `command -v supabase curl` under `env -i` resolve to `$F/bin`. Then the dry run; `grep -n '▶' $F/out.txt`; `grep -c -E 'fake-db-BBB\|re_fake_DDD\|fake-notify-EEE\|fake-ts-CCC\|fake-tok-AAA' $F/out.txt`; `test -e $F/calls.log && wc -l < $F/calls.log \|\| echo absent`. Last: `rm -rf "$F"` (path checked non-empty first) | `0`; `absent`; fakes resolve. Dry run exit 0; step 5 lists `account-admin leads notifications assignment-files`; secret matches **0**; `calls.log` absent or 0 lines. Sandbox gone. **Any guard failing: skip the run part and report** | F |
| E-11 | 2.11, 2.7 | DB objects | Bucket private, policies and grants as designed | `q "select public, file_size_limit, array_length(allowed_mime_types,1) from storage.buckets where id='assignment-files'"`; `q "select cmd, roles::text from pg_policies where schemaname='storage' and tablename='objects' and policyname like 'Assignment files:%' order by cmd"`; for each of `staff_register_attachment(uuid,text,text)`, `staff_remove_attachment(uuid)`, `student_register_file(uuid,text,text)`, `student_remove_file(uuid)`, `assignment_storage_objects(uuid)`, `student_submit(uuid)`: `q "select has_function_privilege('anon','public.<sig>','execute'), has_function_privilege('authenticated','public.<sig>','execute')"`; `q "select has_table_privilege('authenticated','public.assignment_files','insert'), has_table_privilege('anon','public.assignment_files','select')"` | `f\|10485760\|5`. Exactly 3 policies: `DELETE`, `INSERT`, `SELECT`, each `{authenticated}`; **no `UPDATE`**, none for `anon`. `anon` execute **f** on all six; `authenticated` **t** on all but `assignment_storage_objects` (**f**). `f\|f` | SQL |

### Phase 2 — fixture accounts (D running)

| ID | AC | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-12 | 2.11 | Fixtures | Apply XA–XD through the real invite flows | As in the fixture table, driving the UI as the E2E invite spec does (Mailpit link → `/portal/join`). Then `q "select email, role, status, is_active from public.profiles where email like 'e2e-item2-%' order by 1"`; `q "select count(*) from public.student_guardians g join public.profiles p on p.id=g.parent_id where p.email='e2e-item2-islap@local.test'"`; `node $SCR/st.mjs e2e-item2-leo@local.test token $SCR/tok-leo.txt; test -s $SCR/tok-leo.txt && echo token` | `isla` student `active t`; `islap` parent `active t` (1 guardian row, Isla); `tutor2` tutor `active t`; `leo` student **`invited`**. Leo's token was issued (password set, join unfinished). 0 console errors on each join | D, SQL |

### Phase 3 — API permission matrix (AC-2.7, AC-2.8, AC-2.11)

Actors: **anon**; **STU** `student@` (Aarav); **ISL** Isla (XA); **PAR** `parent@` (Aarav and Noah);
**IPA** Isla's parent (XB); **TUT** `tutor@` (maths and interview classes); **TU2** tutor2 (XC, no
class); **AD2** `admin-aal2`; **AD1** `admin-aal1` (English tutor, known non-bug 4); **DEA**
`student@`'s saved token after deactivation (XU, E-23 only); **INV** Leo (XD).

Objects (E-13): **A1** attachment on `$UPLOAD` (published, maths); **D1** attachment on `$RATIO`
(draft, maths); **E1** attachment on `$PERS` (published, English; Noah is enrolled); **FA**
Aarav's registered file on `$UPLOAD`; **UA** Aarav's unregistered upload on `$UPLOAD`; **FI**
Isla's registered file on `$UPLOAD`.

**Matrix M-R (read).** "Y" = the actor gets it through **every** route open to them (staff:
`GET /rest/v1/assignment_files` row, Storage `list`, `get`, `sign`; families: the `attachments` /
`files` / `unfinishedUploads` keys of their view RPC, Storage `get`, `sign`). "N" = absent from
every route and every Storage call refused or empty. "IP" = Aarav in progress; "SUB/RET" = Aarav
submitted, then returned. FI stays in progress throughout.

| Actor | A1 | D1 | E1 | FA (IP) | UA (IP) | FA (SUB/RET) | UA (SUB/RET) | FI |
|---|---|---|---|---|---|---|---|---|
| anon | N | N | N | N | N | N | N | N |
| STU | Y | N | N | Y | Y | Y | Y (own; can't remove) | N |
| ISL | Y | N | N | N | N | N | N | Y |
| PAR | Y | N | **Y** (Noah) | N | N | **Y** | N | N |
| IPA | Y | N | N | N | N | N | N | N |
| TUT | Y | Y | N | N | N | **Y** | N | N |
| TU2 | N | N | N | N | N | N | N | N |
| AD2 | Y | Y | Y | N | N | **Y** | N | N |
| AD1 | N | N | Y | N | N | N | N | N |
| DEA, INV | N | N | N | N | N | N | N | N |

**Matrix M-W (write while in progress).** Upload target → actors that get **200**; every other
actor is refused (`"403"`, or 401 for anon):
- `$UPLOAD/submissions/<own student id>/<uuid>.pdf`: STU, ISL.
- `$UPLOAD/submissions/$AARAV/<uuid>.pdf`: STU only.
- `$UPLOAD/attachments/<uuid>.pdf`: TUT, AD2.
- `$PERS/attachments/<uuid>.pdf`: AD2, AD1.
- `$FRACP/submissions/$AARAV/…` (paper) and `$RATIO/submissions/$AARAV/…` (draft): nobody.

| ID | AC | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-13 | 2.1, 2.3 | Fixture XS | Build the in-progress state through the app's own two steps (upload, then register) | A1: `st.mjs tutor@local.test up $UPLOAD/attachments/$(uuid).pdf $SCR/files/worksheet.pdf application/pdf`, then `staff_register_attachment` as `tutor@` (name `worksheet.pdf`). D1 the same on `$RATIO` as `tutor@`. E1 on `$PERS` as `admin-aal2`. FA, FI: `up <own folder>/$(uuid).pdf :2048 application/pdf` + `student_register_file` as STU / ISL. UA: STU upload only (`:2048`). Save every path and id in `$SCR/xs.env`, and FA's stored size: `q "select metadata->>'size' from storage.objects where name='<FA path>'" > $SCR/fa-size.txt`. `res $UPLOAD $AARAV`; `res $UPLOAD $ISLA`; `nobj ''`; `q "select count(*) from public.assignment_files"` | Each upload 200, each register 200 returning the file id = the path's uuid. Aarav `in_progress:-:-`, Isla `in_progress:-:-` (first file starts the work). Objects **6**, rows **5** | API, SQL |
| E-14 | 2.7, 2.11 | Read: table | `assignment_files` rows per actor (IP) | For each actor except DEA: `node $SCR/as.mjs <who> GET "/rest/v1/assignment_files?select=id,student_id,assignment_id"` | Rows exactly as M-R's staff columns: TUT → A1, D1; AD2 → A1, D1, E1; AD1 → E1; TU2 → `[]`; STU, ISL, PAR, IPA, INV → `[]` (non-bug 6); anon 401 or `[]`. **No** student row (FA, FI) for anyone | API |
| E-15 | 2.7, 2.10, 2.11 | Read: family views | View JSON per family actor (IP) | STU/ISL: `student_assignment {"target":"$UPLOAD"}`, also `$RATIO`, `$PERS`. PAR: `parent_child_assignment` for (Aarav, `$UPLOAD`), (Noah, `$PERS`), (Aarav, `$RATIO`). IPA: (Isla, `$UPLOAD`), (Aarav, `$UPLOAD`). INV: `student_assignment` `$UPLOAD`. Print `jq '{a:[.attachments[].name], f:[.files[].name], u:(.unfinishedUploads\|length)}'` | STU `$UPLOAD`: a=[worksheet.pdf], f=[FA], u=1. ISL: a=[worksheet.pdf], f=[FI], u=0. `$RATIO` (draft) → null / not found for both, never D1. `$PERS` for STU/ISL → not found. PAR (Aarav,`$UPLOAD`): a=[A1], **f=[]**, **u=0**. PAR (Noah,`$PERS`): a=[E1]. PAR (Aarav,`$RATIO`): no data. IPA (Isla): a=[A1], f=[], u=0. IPA (Aarav): **403 `42501`**. INV: refused, no data | API |
| E-16 | 2.7, 2.11 | Read: Storage | `list`, `get`, `sign` per actor per object (IP) | For each actor (except DEA) and each of A1, D1, E1, FA, UA, FI: `st.mjs <who> get <path>`; `st.mjs <who> sign <path>`. Plus `st.mjs <who> list $UPLOAD/` and `list $UPLOAD/submissions/$AARAV/` | Each cell matches M-R: Y → `get` 200 with the right type, `sign` 200 with `life 60`; N → `get` 400/404, `sign` 400/404, never a URL. `list` shows only Y objects (TUT `$UPLOAD/` → `attachments` only; STU → own folder; anon 400/401) | API |
| E-17 | 2.11 | No public URL | Nothing is public | For each of the 6 paths: `st.mjs anon pub <path>`; `st.mjs anon get <path>`; `st.mjs anon sign <path>` | `pub` **400/404** for all; `get` and `sign` 400/401, no URL | API |
| E-18 | 2.3, 2.11 | Write matrix | Uploads per M-W (IP) | For each actor and each M-W target: `st.mjs <who> up <target> :2048 application/pdf`. Clean up every 200 with `st.mjs <who> del <path>` straight away (unregistered, so the uploader may remove it). Then `nobj ''` | 200 exactly for M-W's actors; every other attempt refused `"403"` (anon 401), nothing stored. Paper `$FRACP` and draft `$RATIO` refused for STU. After clean-up objects **6** again | API |
| E-19 | 2.3, 2.11 | Path rules | Odd paths refused (as STU) | `up` each: `$UPLOAD/submissions/$AARAV/../$ISLA/$(uuid).pdf`; `…/$AARAV/$(uuid).PDF`; `…/$AARAV/$(uuid).html`; `…/$AARAV/notauuid.pdf`; `…/$AARAV/$(uuid).pdf/x.pdf`; `$(uuid)/submissions/$AARAV/$(uuid).pdf` (no such assignment); `$UPLOAD/$(uuid).pdf`; `$UPLOAD/submissions/$AARAV/sub/$(uuid).pdf` | All refused (`"403"` or 400), objects still **6** | API |
| E-20 | 2.3, 2.4, 2.11 | Register rules | The register RPC refuses what it should | As STU unless said: (a) register Isla's FI path → `invalid_input`; (b) a path never uploaded → `file_missing`; (c) A1's path → `invalid_input`; (d) TUT uploads an attachment, STU registers it with `student_register_file` → `invalid_input`; (e) STU uploads U2 into Aarav's folder, then **ISL** calls `student_register_file` with U2's path → `invalid_input`; (f) register FA's path again → error (unique, `23505` or mapped), still 1 row; (g) STU uploads a fresh object U3 into Aarav's folder; register U3 with display names `""`, `"   "` and 197 × `a` + `.pdf` (201 characters; the RPC doesn't shorten names) → `invalid_input` each; then 196 × `a` + `.pdf` (200 characters) → OK; then `student_remove_file` on it and `st.mjs student@local.test del <U3 path>`. UA stays untouched; (h) PAR `student_register_file` → `not_student`; TU2 `staff_register_attachment` on `$UPLOAD` → `not_found`; AD1 on `$UPLOAD` → `not_found`; anon → 401; (i) INV → `not_student` or `not_found` | Each as listed, nothing registered by the refused calls (`rows $UPLOAD` unchanged apart from (g)'s add-and-remove). U3 gone after (g) (`del` removes 1); UA's object still there. Objects left by (d)/(e) cleaned up by their uploader; objects back to **6** | API |
| E-21 | 2.7, 2.11 | Remove rules | Only the owner removes, and only through the RPC (IP) | (a) STU `student_remove_file` on FI → `not_found`. (b) ISL on FA → `not_found`. (c) TUT, TU2, PAR, STU `staff_remove_attachment` on E1 → `not_found` (TUT isn't English's tutor). (d) STU `st.mjs del` FA's path (registered) → `200 []`; TUT `del` UA → `200 []`; TUT `del` A1's path (registered) → `200 []`. (e) `nobj ''`, `rows $UPLOAD` | Each refusal as listed; Storage deletes remove **0** (registered objects can only go through the RPC first, so no row points at a missing file). Objects **6**, rows unchanged | API |
| E-22 | 2.7 | Replace, move, copy | No overwrite (IP) | STU: `up <FA path> :4096 application/pdf upsert`; `put <FA path> :4096 application/pdf`; `move <FA path> $UPLOAD/submissions/$AARAV/$(uuid).pdf`; `copy <FI path> $UPLOAD/submissions/$AARAV/$(uuid).pdf`. TUT: `put <A1 path> …`; `move <A1 path> …`. Then `q "select metadata->>'size' from storage.objects where name='<FA path>'"` | Upsert/PUT/move refused for both (no UPDATE policy); copy of Isla's file refused (source not readable). FA's size equals `$SCR/fa-size.txt` from E-13 (2048). Record what `copy` of the student's **own** FA to a new own path does while in progress (an unregistered extra object, like an upload: allowed); clean up | API |
| E-23 | 2.11 | Deactivated | A deactivated account sees and does nothing (XU) | `st.mjs student@local.test token $SCR/tok-stu.txt`. As `admin@` in the UI, deactivate Aarav's student account. With `file:$SCR/tok-stu.txt`: `student_assignment $UPLOAD`; `get`/`sign` FA, A1; `up` own folder; `student_register_file`; `student_remove_file` FA; `student_submit $UPLOAD`. Then reactivate in the UI and sign in as `student@` | Every call refused or empty: no file names, no URL, no object created (`nobj ''` = 6), FA row still there, status still `in_progress`. After reactivation `student@` signs in and sees FA again | API, D |
| E-24 | 2.11 | Invited | A still-invited account sees nothing (XD) | With `file:$SCR/tok-leo.txt` (refresh with `st.mjs … token` if over 50 min): `student_assignment $UPLOAD`; `student_assignments`; `list $UPLOAD/`; `get`/`sign` A1 and FA; `up $UPLOAD/submissions/$LEO/$(uuid).pdf`; `student_register_file` | No assignment data, no file, no URL; upload refused; register `not_student`/`not_found`; objects 6 | API |
| E-25 | 2.1, 2.11 | Draft attachments | Families see attachments only once published (XT) | As `tutor@` (API, as the dialog does): insert draft file hand-in `e2e-item2-draft` in maths, add attachment T1. STU/ISL/PAR/IPA: view + `sign` T1 → nothing. Publish (`PATCH … status=published`); repeat → all four see T1 and `sign` gives `life 60`. Unpublish (no work yet) → hidden again. Delete it with `FN tutor@local.test …` | Draft: 0 for all four. Published: T1 for all four. Unpublished: 0 again. Delete `200 ok`, `removedObjects 1`, objects back to **6** | API |
| E-26 | 2.6, 2.7 | Submitted read matrix | Apply XS2: Aarav submits; read again | `node $SCR/as.mjs student@local.test POST /rest/v1/rpc/student_submit '{"target_assignment":"'$UPLOAD'"}'`; `res $UPLOAD $AARAV`; `ob $UPLOAD`; re-run E-14, E-15, E-16 for FA and UA | Returns `"submitted"`; `submitted:-:-` (**not** returned: a file hand-in never auto-returns); `ob` empty. Reads match M-R's SUB column: FA now Y for STU, PAR, TUT, AD2; still N for ISL, IPA, TU2, AD1, anon, INV. UA: STU only (view lists it, `sign` OK); PAR view `u=0` | API, SQL |
| E-27 | 2.6, 2.7 | Locks after hand-in | Nobody adds, removes or replaces | STU: `up` own folder → `"403"`; `student_register_file` on UA's path → `already_submitted`; `student_remove_file` FA → `already_submitted`; `del` UA → `200 []`; `up … upsert` / `put` / `move` FA → refused; `copy` FA to a new own path → refused. TUT, AD2: `put`/`del`/`move` FA → refused / `[]`. ISL (still in progress) adds and removes a file of her own → 200 (her lock is separate) | As listed; FA and UA still stored, FA row unchanged, objects back to 6 after Isla's own clean-up | API |
| E-28 | 2.7, 2.9 | Returned | Apply XS3: tutor returns with a mark; read and lock again | `$CRON_OFF`. As `tutor@`: `PATCH /rest/v1/assignment_results?assignment_id=eq.$UPLOAD&student_id=eq.$AARAV '{"mark":18,"feedback":"e2e","status":"returned"}'`; `res $UPLOAD $AARAV`; re-run E-16 for FA, then E-27's STU write legs. `q "delete from public.email_outbox where assignment_id='$UPLOAD'"`; `$CRON_ON` | `returned:18:<TUT id>`. Reads as SUB. Every write still refused. Cron `t` | API, SQL |
| E-29 | 2.8 | Staff close-out refused | Staff can't set Submitted/Marked on a file hand-in; drafts stay hidden | As `tutor@` and as `admin-aal2`: `PATCH …assignment_results?assignment_id=eq.$UPLOAD&student_id=eq.$ISLA` with `{"status":"submitted"}`, `{"status":"marked"}`, `{"status":"returned"}`; `res $UPLOAD $ISLA`; then E-16 for FI as TUT, AD2, IPA | Each refused with `invalid_status` (or 0 rows changed); Isla stays `in_progress`; FI still N for TUT, AD2, IPA | API |
| E-30 | — | Restore XS | Clean the matrix state | `reset_work $UPLOAD`; remove D1 (`staff_remove_attachment` as `tutor@`, then `st.mjs tutor@local.test del`), E1 (as `admin-aal2`); `nobj ''`; `q "select count(*) from public.assignment_files"` | `objects=0 rows=0`; **0**; **0** | API, SQL |

### Phase 4 — tutor attachments and the file hand-in type (D)

| ID | AC | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-31 | 2.2 | Create file hand-in | Tutor creates a File hand-in draft (XT `e2e-item2-T2`) | As `tutor@`, `/portal/assignments` → new assignment in maths. Read the dialog: switch label, hint, max-mark field and hint. Try max mark `0`, `1001`, `abc`, then `20`; save with the switch on | Switch "File hand-in: students upload photos or PDFs of their work", hint "No questions. Students hand in files, and you mark them with one overall mark."; max-mark hint "For paper homework and file hand-ins. Leave empty for feedback only." `0`, `1001`, `abc` refused inline (existing `validateAssignment`); `20` saves. Detail page: draft note `draftNoteFileHandin` text; **no** question editor; Attachments card shows "No files attached. Add a worksheet or notes for your students."; `q "select is_file_handin, max_mark, status from public.assignments where title='e2e-item2-T2'"` = `t\|20\|draft`. 0 console errors | D |
| E-32 | 2.2 | Type lock | Switch rules in the UI and the API | 1. Edit T2 (draft, 0 questions): switch off → save → `is_file_handin f` (paper); on again → `t`. 2. Open the edit dialog of `$RATIO` (draft **with** questions): no switch (D6); cancel. 3. API as `tutor@`: `PATCH /rest/v1/assignments?id=eq.$RATIO '{"is_file_handin":true}'` → `file_handin_has_questions`; `POST /rest/v1/assignment_questions` onto T2 → `file_handin_has_no_questions`. 4. Publish T2 (E-34 first), then the edit dialog shows the switch **disabled** with "The type can’t change after publishing."; API `PATCH …T2 '{"is_file_handin":false}'` → `assignment_published` | As listed. `$RATIO` unchanged (`is_file_handin f`, questions intact). After 4, T2 still `t` | D, API |
| E-33 | 2.1, 2.12 | Attach and remove | Tutor attaches to the draft T2 | On T2: Add files → `worksheet.pdf`, `essay.docx`, `<img src=x onerror=alert(1)>.pdf` (with a `dialog` listener). Read each row. Remove the DOCX: Cancel once, then confirm. Then add 3 more (5 in all) and pick a 6th | Each row: name as plain text, size (`worksheet.pdf` and the HTML-named copy are 15 B → "1 KB"; `essay.docx` → "2 KB"), **Download**, **Remove**. HTML name shown literally; 0 dialogs; 0 `img[src="x"]` in the card. Remove opens "Remove this file?" with `"essay.docx" will be removed. This can’t be undone.`; Cancel keeps it; confirm removes the row, `rows` and `objs` drop by 1. 6th: "You can add up to 5 files." on its row, **0 Storage POSTs** for it, rows stay 5. 0 console errors | D |
| E-34 | 2.1, 2.2 | Publish | Publishing a file hand-in; attachments stay editable | Publish T2. Read the confirm text. After publishing remove one attachment and add one | Confirm text exactly "Every student in Selective Entry Maths & Reasoning will see it and can upload their work."; status `published`; remove and add both work on the published assignment (AC-2.1 "draft or published") | D |
| E-35 | 2.1 | Attachments on paper and online | Every kind takes attachments; families download them | As `tutor@`: attach `worksheet.pdf` to `$FRACP` (paper) and `$FRACQ` (online). As `student@`: open both; Download each (Playwright `download` event). As `parent@`: Aarav → both; Download. Then the tutor removes both attachments | Student and parent each see the "Attachments" card with the file on both pages; each download's `suggestedFilename()` = `worksheet.pdf` and its bytes equal the file; page URL unchanged after download. No Remove/Add for families. After removal: rows 0 on both | D |
| E-36 | 2.13 | Empty states | "No files attached" for families | As `student@` and `parent@` (Aarav): `$FRACP`, `$WORD`, `$PATT` | Each shows the Attachments card with exactly "No files attached" (no staff hint text) | D |
| E-37 | 2.1, 2.11 | Admin and other tutor in the UI | Admin manages any class; tutor2 sees nothing | As `admin@` (two-step): on T2 add and remove an attachment. As tutor2: open `/portal/assignments/<T2 id>` and `/portal/assignments` | Admin: both work. Tutor2: no assignment data (not-found / no-access message as for any other class's assignment), no Attachments card, T2 not in the list; record refused RPCs; 0 console errors | D |
| E-38 | 2.2, 2.3 | Student home | Kind-based chip and action | As `student@`: `/portal/student` with T2 and `$UPLOAD` not started. Then, through the API as STU, upload and register one file on `$UPLOAD` (`st.mjs … up` + `student_register_file`); reload the home page; then `reset_work $UPLOAD` | File hand-ins show the chip "Upload your work" and action **Start**; after the API file, `$UPLOAD`'s action is **Continue**. `reset_work` prints `objects=0 rows=0`. Paper shows "On paper: hand it in to your tutor" and **Open**; online shows "x of y answered" as before. Delete T2 through the UI (E-81's flow) at the end of this case | D |

### Phase 5 — student uploads and file checks (D, clean start before each case)

| ID | AC | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-39 | 2.3 | Upload states | First file on `$UPLOAD` | As `student@`, `/portal/student/assignments/$UPLOAD`: Attachments card + "Your files" card ("No files yet."), Add files → `worksheet.pdf`. Record the row text over time (poll every 50 ms). `res $UPLOAD $AARAV` | Row goes "Getting ready…"/"Uploading…" → "Uploaded", then lists name, size, Download, Remove. Exactly 1 Storage POST and 1 `student_register_file`. DB `in_progress` (AC-2.3: first file moves Not started → In progress). Limits hint "PDF, Word (.docx) or photos. Up to 5 files, 20 MB in total." shown. 0 console errors | D |
| E-40 | 2.3 | Try again | Upload failure, then Try again | `page.route('**/storage/v1/object/assignment-files/**', r => r.abort())` once; pick `worksheet.pdf`; unroute; click **Try again** | First: the row shows an error message and **Try again**; nothing stored (`nobj $UPLOAD/` = 0, rows 0). Try again → "Uploaded", rows 1, objects 1 | D |
| E-41 | 2.3 | Register failure | The upload works, the register fails | Route `**/rest/v1/rpc/student_register_file` to `{status:500}` once; pick a PDF; unroute; Try again | Error + Try again shown; the service removed the uploaded object (best effort): objects 0, rows 0; no "Upload didn’t finish" row. Try again → Uploaded, objects 1, rows 1 | D |
| E-42 | 2.4 | Allowed types | Every allowed type is accepted | Clean start. Pick, in two batches (5-file limit): `worksheet.pdf`, `essay.docx` (type set by Playwright), `essay.docx` with an **empty type** (§1 DataTransfer method), `photo-2.jpg`; then clean start and `scan.png`, `photo.webp` (made in the page). `rows $UPLOAD` | All "Uploaded". Stored types: PDF `application/pdf`; both DOCX `application/vnd.openxmlformats-officedocument.wordprocessingml.document`; JPEG, PNG and WebP stored as `image/jpeg` with names ending `.jpg` (`scan.jpg`, `photo.jpg`). Paths end `.pdf` / `.docx` / `.jpg` | D, SQL |
| E-43 | 2.4, 2.15 | Refused types | Wrong types refused before upload, each with its message | Pick one at a time: `notes.txt`, `page.html`, `logo.svg`, `anim.gif`, `old.doc`, `tool.exe`, `work.zip`, `IMG_4021.heic`, `IMG_4022.HEIC` with an empty type, `broken.jpg` | `.txt/.html/.svg/.gif/.doc/.exe/.zip`: "This type of file can’t be added. Use a PDF, a Word document (.docx) or a photo (JPEG, PNG or WebP)." Both HEIC: the `heicUnsupported` text exactly. `broken.jpg`: "We couldn’t read this photo. Try a JPEG or PNG." **0 Storage POSTs** across the case; objects 0; status not started (no result row) | D |
| E-44 | 2.4 | Document size | 10 MB limit, on both sides of it | Pick `pdf-10485761.pdf`, `big.docx` (11 MB), then `pdf-10485760.pdf` | 10 MB + 1 B and 11 MB DOCX: "This file is over 10 MB.", 0 Storage POSTs for them. Exactly 10 MB: Uploaded; stored size 10485760 | D |
| E-45 | 2.4 | 6th file | Count limit, with and without unfinished uploads | Clean start. Pick 7 PDFs at once. Then clean start; as STU via API upload 1 object **without** registering (an unfinished upload); reload; pick 5 PDFs | First: 5 upload one at a time (Storage POSTs strictly sequential: each starts after the previous response), the 6th and 7th rows say "You can add up to 5 files." with 0 POSTs; rows 5. Second: 4 upload, the 5th is refused with the same message (D7: an unfinished upload uses a slot) | D, API |
| E-46 | 2.4 | Total | 20 MB per student per assignment | Clean start. Pick `pdf-9961472.pdf` ×2 (9.5 MB each), then `pdf-1572864.pdf` (1.5 MB). Clean start; pick `pdf-10485760.pdf` twice | First: the third is refused "Files can add up to 20 MB in total.", 0 POSTs for it, rows 2. Second: both upload (exactly 20 MB is allowed), rows 2, sum 20971520 | D |
| E-47 | 2.4 | Empty file | A 0-byte file | Pick `empty.pdf` | Refused **before upload** on its row with exactly "This file is empty. Check it opens, then add it again." (`WORK_FILES.errors.empty`, `e178b17`); **0 Storage POSTs**; objects 0, rows 0. The JPEG and API legs are E-118 | D |
| E-48 | 2.4 | Server refusals | The same files refused through the API (browser bypassed) | Clean start. As STU into own folder, in this order: (1) `up … $SCR/files/page.html text/html` → `"415"`; (2) `up … $SCR/files/logo.svg image/svg+xml` → `"415"`; (3) `up … :11534336 application/pdf` → `"413"`; (4) `up <p1>.jpg :2097153 image/jpeg` → 200, then register → `file_too_large`; (5) `up <p2>.jpg :2097152 image/jpeg` + register → OK; (6) `up` 2 × `:10485760` PDFs + register each (with p2 present: first OK, second → `files_too_large`); (7) straight away: `student_assignment` → `<p1>` is in `unfinishedUploads`; STU `del <p1>` → 1 removed; (8) clean start; 5 PDFs uploaded + registered, a 6th `up` → `"403"`. After each refusal `nobj` / `rows` | Each code as listed (the 415s come before any 5-file state, so they can't be masked by a 403). Refused files are never registered. `<p1>` is listed as unfinished until STU removes it in (7) | API |
| E-49 | 2.12 | Names | HTML, long and non-ASCII names | Clean start. Pick `<img src=x onerror=alert(1)>.pdf`, the 250-char `LLL….pdf`, `Aarav’s working – Q1 ✓.pdf`. Hand in (E-61 steps). Check the student page, the tutor submission page, the parent page, and the Remove dialog (before hand-in) | 0 dialogs on every page; 0 `img[src="x"]` inside any files card; literal text visible. Long name stored as exactly 200 characters ending `.pdf` (`q "select char_length(file_name) …"`), wraps without overflow at 360 px. Non-ASCII name shown exactly; download `suggestedFilename()` equals it | D, SQL |
| E-50 | 2.3, 2.7 | Unfinished upload | A stuck upload shows with Remove, for the student only | Clean start. As STU via API upload 1 PDF without registering. Reload the student page; as `parent@` and `tutor@` open their pages for `$UPLOAD`/Aarav. Student: Remove the unfinished row (confirm) | Student: one row "Unfinished upload" with "Upload didn’t finish" and Remove (no Download); confirm text names "Unfinished upload"; after Remove objects 0. Parent and tutor: no such row (and no file) | D, API |
| E-51 | 2.3 | Paper homework | No upload control on paper | As `student@` open `$FRACP`; `page.locator('input[type=file]').count()`; read the paper note | 0 file inputs, no Add files button; paper note shown; Attachments card present. (Server refusal: E-18) | D |
| E-52 | 2.3, 2.6 | Online work with files | Files are optional and lock with the answers | `reset_work $FRACQ`. As `student@` on `$FRACQ`: add `worksheet.pdf`, answer every question, Hand in (existing confirm). Then reopen; `res $FRACQ $AARAV`; as `tutor@` open Aarav's submission | Before hand-in the "Your files" card sits above the questions. Hand in works with a file; status `submitted`. After: files card read-only (0 Remove, 0 inputs), answers locked as today. Tutor sees the file under "Files handed in". `reset_work $FRACQ` at the end | D |
| E-53 | 2.3, 2.6 | Online auto-return with a file | All-multiple-choice work with a file | `reset_work $TABLES`. As `student@` on `$TABLES`: add a file, answer, Hand in. `res $TABLES $AARAV`; `ob $TABLES`; as `tutor@` and `parent@` open it | Status `returned`, `marked_by` empty (existing auto-return). Files read-only; tutor and parent see the file (status Returned, AC-2.7). `ob` **empty** (item 3: auto-return sends nothing). `reset_work $TABLES` at the end | D, SQL |
| E-54 | 2.15 | Picker | `accept`, no `capture`, keyboard | On the student file hand-in: `input.getAttribute('accept')`, `hasAttribute('capture')`, `multiple`. Keyboard only: Tab to Add files, press Enter, then Space (`page.waitForEvent('filechooser', {timeout: 2000})`). Accessible names: `getByRole('button', {name: 'Download worksheet.pdf'})`, `'Remove worksheet.pdf'` | `.pdf,.docx,image/jpeg,image/png,image/webp,image/heic,image/heif`; **false**; true. Enter or Space opens the file chooser (record which; **neither** = a keyboard accessibility bug, minor). Both accessible names found | D |

### Phase 6 — photos (AC-2.5), `[ASSUMPTION]` synthetic 12 MP photos

| ID | AC | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-55 | 2.5 | Stored size | Three 12 MP photos are stored at ≤ 2 MB | Clean start. As `student@` pick `photo-1.jpg`, `photo-2.jpg`, `photo-3.jpg` together. `objs $UPLOAD/`. Download each stored file through the app to `$SCR/dl/`; `node $SCR/tools/probe-bitmap.mjs $SCR/dl/*`. Screenshot the card | Each stored size **≤ 2097152 B** (expect ≈ 0.45–0.6 MB, §1 table); type `image/jpeg`; dimensions 2000 × 1500, 2000 × 1500, 1500 × 2000; names `photo-1.jpg` …. The TSR records a table: name, size as picked, size stored, dimensions, and the 3-photo total (AC-2.5's "≈ 3–6 MB" estimate is for real photos; record the difference). `[ASSUMPTION]` synthetic photos (ruling a); E-59 repeats the check as a gate case | D, SQL |
| E-56 | 2.5, 2.4 | Location data | EXIF and GPS are stripped | From E-55: `node -e` scan of the first 64 KB of the original and the stored `photo-1.jpg` for `Exif\0\0` and the GPS IFD tag bytes (`0x8825`); also the stored file's total length vs. the APP1 marker `FFE1` count | Original: `Exif` **1**, GPS pointer present. Stored: `Exif` **0**, no `FFE1` segment, no GPS bytes | Repo |
| E-57 | 2.5 | Rotation | A photo taken upright stays upright | Clean start. Pick `photo-rotated.jpg`; download the stored file; `probe-bitmap.mjs` and `sips -g pixelWidth -g pixelHeight` on it | Stored **1500 × 2000** (portrait: the camera's rotation applied before re-encoding, `createImageBitmap` default). 2000 × 1500 would mean the photo is stored sideways: a bug (major for hand-written work) | D |
| E-58 | 2.4, 2.5 | Other images | Small, PNG, WebP and worst case | Clean start. Pick `small.jpg`, `scan.png`, `photo.webp` (page-made), `noise-4000.jpg`, `noise-2000.jpg`. Download and probe each | `small` stored 1200 × 900 (not enlarged), re-encoded (no `Exif`). PNG and WebP stored as JPEG, 2000 × 1500. Both noise files uploaded and ≤ 2 MB (expect ≈ 1.36 / 1.74 MB); record sizes. Non-bug 14 explains why the "still over 2 MB" refusal isn't seen here | D |
| E-59 | 2.5 | Three sample photos `[ASSUMPTION] synthetic` | AC-2.5's "three sample photos", on the synthetic set (ruling a) | Source: `$SCR/real/` if Saurabh supplied 3 photos (S1, optional), else `photo-1.jpg`, `photo-2.jpg` and `photo-rotated.jpg` from `$SCR/files`. Clean start; upload the three through the app; `objs $UPLOAD/`; download each stored file; E-56's `Exif` scan and `probe-bitmap.mjs` on each. Record which source was used | Each stored ≤ **2097152 B**; `Exif` **0** in each; each upright (long edge matches the source's orientation after EXIF rotation, e.g. `photo-rotated` → 1500 × 2000). **PASS or FAIL, never N/A.** Sizes recorded in the TSR | D, SQL |

### Phase 7 — hand-in, marking, parent view (D; `$UPLOAD`, clean start at E-60)

| ID | AC | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-60 | 2.6 | Needs a file | Hand in needs at least 1 file | As `student@` on a clean `$UPLOAD`: read the Hand in button; API `student_submit $UPLOAD` | Button **disabled**, text under it "Add at least one file before you hand it in."; API → `no_files` (an error, not `submitted`); no result row created by the API call | D, API |
| E-61 | 2.6 | Confirm and hand in | Hand in asks first, then locks; never auto-returns | Add `worksheet.pdf` and `photo-1.jpg`. Click Hand in: read the dialog; Cancel; `res`. Click again, confirm. `res`; `q "select submitted_at is not null from public.assignment_results …"`; `ob $UPLOAD`; `WORKER`; `res` again; student home | Dialog "Hand in your work?" + "You’re handing in 2 files. You can’t add or remove files after this."; Cancel → still `in_progress`. Confirm → "Handed in! Your tutor will mark it soon."; `submitted:-:-`, `t`; `ob` empty; after the worker still `submitted` (**never auto-returns**, 02 risk 1). Page: files read-only (0 Remove, 0 file inputs, Download works). Home: under "Waiting for marking", "Handed in <date>" | D, SQL |
| E-62 | 2.6, 2.7 | Stale tab | A second tab can't change handed-in work (self-contained, one script) | Clean start. As `student@` add `worksheet.pdf` and `photo-1.jpg` in tab A. Open tab B on the same page (both show 2 files). In tab A hand in (confirm). Then in tab B, without reloading: Add files → a PDF; Remove on `worksheet.pdf` (confirm). `rows $UPLOAD`; `nobj $UPLOAD/` | Add: the row shows "This file can’t be added here. The work may already be handed in, or it has 5 files."; 0 new objects, 0 new rows. Remove: an error shown, the file stays (rows 2). Record the Remove message for S4: expected `alreadySubmitted`, "This work has already been submitted, so answers can’t change.". 0 uncaught `pageerror`. `reset_work $UPLOAD` at the end | D |
| E-63 | 2.6 | Hand in during an upload | Hand in is held back while a file uploads (`7a90c98`) | Clean start; add 1 PDF (Uploaded). Throttle uploads (`page.route` delaying `**/storage/v1/object/assignment-files/**` by 4 s), pick `pdf-9961472.pdf`. While its row says "Uploading…": `expect(getByRole('button', {name: 'Hand in'})).toBeDisabled()`. **Don't click it.** After "Uploaded": `toBeEnabled()`. Then `rows`; `nobj $UPLOAD/`; `q "select count(*) from storage.objects o where o.bucket_id='assignment-files' and o.name like '$UPLOAD/%' and not exists (select 1 from public.assignment_files f where f.storage_path=o.name)"` | Disabled during the upload, enabled after it. rows 2 = objects 2; unregistered objects **0** | D, SQL |
| E-64 | 2.6 | Double click | Confirming twice sends one hand-in | Clean start, add a file; open the dialog; double-click the confirm button | 1 `student_submit` call answering 200 (or a second that the UI ignores); no error shown; `submitted` | D |
| E-65 | 2.6 | Late | Late hand-in is labelled (XL) | Apply XL. Clean start; add a file; hand in. As `tutor@`: submissions list and submission page. As `student@` and `parent@`: the assignment page | "Late" on the tutor's list and page and the family pages, as for online work today. Restore XL | D |
| E-66 | 2.3 | Unpublish | Unpublish blocked once a student has started | Clean start. As `student@` add one file to `$UPLOAD`; then as `tutor@` try to unpublish `$UPLOAD`. Separately: temp published file hand-in `e2e-item2-T3` with no work → unpublish → re-publish; delete T3 through the function | With Aarav in progress: unpublish refused with the `hasSubmissions` message; status stays `published`. T3: unpublish works (status `draft`), re-publish works | D |
| E-67 | 2.9 | Submissions list | "Files" column | Clean start. Aarav adds 3 files and hands in; Isla (XA) adds 1 file and stays in progress (API). As `tutor@`, `$UPLOAD` page: read the table | Column header "Files"; Aarav **3**; Isla blank (in progress: RLS hides her row); Leo blank. Progress text uses the submissions wording (`SUBMISSIONS.progress`) | D, API |
| E-68 | 2.9 | Submission page | Files with Download; mark field | Open Aarav's submission. Read the files card; Download each (event, filename, bytes, page URL unchanged); `document.body.innerHTML.includes('/object/sign/')` | "Files handed in" card with 3 rows, Download only (no Remove/Add). Downloads match the uploads. Signed URL never in the DOM (**false**). Field "Mark (out of 20)" with hint "Optional. Leave it empty to return the work with feedback only." | D |
| E-69 | 2.2, 2.9 | Mark validation | Mark limits | Type `21`, `-1`, `20.5`, `abc`, then Save each; then `0` Save; then `18.5` Save; `res` after each Save that succeeds | `21`, `-1`, `20.5`, `abc` refused inline (no request saved, `res` unchanged). `0` saved (`submitted:0`); `18.5` saved. API: `PATCH … '{"mark":21}'` as `tutor@` → `mark_too_high` | D, API |
| E-70 | 2.9 | Save without return | A saved mark isn't shown before Return | After E-69 (mark 18.5, not returned): as `student@` and `parent@` open the page | Status "Waiting for marking"; **no** mark, no feedback shown; the view JSON has no mark | D, API |
| E-71 | 2.9, 2.10 | Return with a mark | Return a file hand-in | `$CRON_OFF`; `curl -s -X DELETE $MP/api/v1/messages`. As `tutor@`: mark `18`, feedback "Clear working", **Return to student**, confirm. `res`; then `student@` and `parent@` pages | "Returned. The student and their parents can see the marks now."; `returned:18:<TUT>`. Student and parent: "Score 18 / 20"-style mark (family wording) and "Clear working"; files read-only with Download. (Email checks: E-79, cron stays off) | D, SQL |
| E-79 | 3.1 × 2.9 | Email on return | A returned file hand-in emails the student and parent | Straight after E-71 (cron off): `ob $UPLOAD`; `WORKER`; `cat $SCR/worker.json`; `mp_to student@local.test`; `mp_to parent@local.test`; `mp_to tutor@local.test`. Read both messages (subject, text with URLs stripped, grep `18` and `Clear working`). Signed out, open the student email's "View feedback" link, sign in as `student@`; same for the parent | Before: `parent:pending`, `student:pending` (hand-in in E-61 queued **nothing**). Worker `200`, `sent: 2`. Mailpit: student **1**, parent **1**, tutor **0**. Subjects `Your work has been marked: Worked solutions: fractions (upload)` and `Aarav's work has been marked: Worked solutions: fractions (upload)`. `18` and `Clear working`: **0** matches. Links land exactly on `/portal/student/assignments/$UPLOAD` and `/portal/parent/children/$AARAV/assignments/$UPLOAD`, showing the mark and the read-only files; 0 console errors; 0 refused RPCs | DB, D |
| E-80 | 3.5 × 2.9 | Once only | Saving again after return sends nothing | As `tutor@` on the returned submission: change feedback, Save ("Already returned…" note). `ob $UPLOAD`; `WORKER`; Mailpit counts. Then `grep -c 'file hand-in' supabase/tests/database/email_outbox.test.sql` (T2.11). `$CRON_ON`. No `reset_work` here: E-74 needs Isla's E-67 file | `ob` still 2 rows `sent`; worker `claimed: 0`; Mailpit still 1 each. pgTAP case present (≥ 1) and passing in E-05. Cron `t` | DB, D |
| E-72 | 2.9 | Return without a mark | The mark is optional | XT `e2e-item2-T4` (published file hand-in, max 20); Aarav hands in 1 file; tutor returns with the mark empty and feedback "Feedback only" | Return works; stored mark `null`; student and parent see "No mark" and the feedback. Delete T4 through the function at the end | D, SQL |
| E-73 | 2.2, 2.9 | No maximum | A file hand-in without a max mark | XT `e2e-item2-T5` (file hand-in, max mark empty), Aarav hands in; tutor opens the submission; Return. API: `PATCH … '{"mark":5}'` as `tutor@` | No Mark field; Return works with feedback only. API → `no_marks`. Delete T5 at the end | D, API |
| E-74 | 2.8, 2.9 | Not handed in | Tutor opens a student who hasn't handed in | `$UPLOAD` → Leo's submission page (and Isla's, in progress from E-67) | Info "Not handed in yet. You can mark it once the student hands in their files."; no files card; no Return button; for Isla, her file is **not** shown | D |
| E-75 | 2.9, 2.13 | Online unchanged | Online submission page with no files | As `tutor@`: `/portal/assignments/$WORD/students/$AARAV` (seed: submitted, no files). Don't return | Answers and marking UI as before; "Files handed in" card with "No files handed in" (AC-2.13); score line from the question marks (`currentScore`), no overall Mark field | D |
| E-76 | 2.10, 2.7 | Parent: in progress | Parent sees attachments, not the child's draft files | Clean start; tutor attaches `worksheet.pdf` to `$UPLOAD`; Aarav adds 2 files (in progress). As `parent@`: Aarav → `$UPLOAD`. Also `parent_child_assignment` JSON | Attachments card with the worksheet (Download works). **No** child's files shown (no "Files handed in" list with Aarav's files); JSON `files: []`, `unfinishedUploads: []`. 0 console errors | D, API |
| E-77 | 2.10 | Parent: handed in | Read-only list once submitted and returned | Aarav hands in. As `parent@`: page; count `input[type=file]`, buttons named Remove / Add files / Try again; Download one. Tutor returns; reload | "Files handed in" lists both files; 0 inputs, 0 Remove, 0 Add files, 0 Try again; Download works. After return: mark/feedback plus the same read-only list | D |
| E-78 | 2.10 | Parent: other kinds | Paper shows attachments only; online shows files once submitted | As `parent@`: Aarav → `$FRACP` with an attachment added by the tutor (then removed); Aarav → `$FRACQ` after E-52's flow (re-run its hand-in with a file) | Paper: Attachments card only, no files list. Online submitted: child's file listed read-only. `reset_work $FRACQ` and remove the attachment at the end | D |

### Phase 8 — item 3 cross-check (Mailpit)

E-79 and E-80 run **inside phase 7, straight after E-71 and before E-72** (review-6a #2): later
cases reset or re-return `$UPLOAD`, which would give them a false PASS. Their rows sit after E-71.

### Phase 9 — delete cascade, links, parallel, removed student

| ID | AC | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-81 | 2.14 | Delete in the UI | Deleting an assignment deletes every file | XT `e2e-item2-T6` (published file hand-in, maths): tutor attaches 2 files; Aarav uploads 2 and hands in; Aarav also has 1 unfinished upload made before hand-in (API); tutor returns it (`$CRON_OFF` first, so an outbox row exists). `nobj <T6>/` (5). As `tutor@` delete T6 from its page (confirm). Record network | Exactly 1 `POST /functions/v1/assignment-files` → 200 `{ok:true, data:{removedObjects:5, leftoverObjects:0}}`; lands on the assignments list; 0 console errors. Then objects **0**, `assignment_files` 0, results 0, `email_outbox` rows for T6 0, assignment row gone. `$CRON_ON` | D, SQL |
| E-82 | 2.14, 2.11 | Function refusals | Who can delete, and bad requests | XT T7 (with 1 attachment, 1 Aarav file submitted). `curl` anon POST → 401; GET as tutor → 405; body `not json` → 400; `{"action":"nope",…}` → 400; `assignmentId:"x"` → 400; a random uuid → 200 `not_found`. As STU, PAR, ISL, IPA, TU2, AD1 → each 200 `not_found` and `nobj <T7>/` unchanged. CORS: `curl -s -D - -o /dev/null -X OPTIONS -H 'Origin: http://evil.example' …`; same with `Origin: http://localhost:5173`. Finally AD2 deletes T7 | As listed; nothing removed by any refused call. CORS: no `Access-Control-Allow-Origin: http://evil.example` (absent or a site origin); the local origin is echoed. AD2: `ok`, `removedObjects 2`, objects 0 | API |
| E-83 | 2.14 | Many objects | More than one batch (05 §6 #5) | XT T8. With `st.mjs service up` (service key bypasses the folder cap) create 101 objects under `<T8>/attachments/`. `FN tutor@local.test '{"action":"delete-assignment","assignmentId":"<T8>"}'` | `removedObjects 101`, `leftoverObjects 0`; objects 0 (two batches: 100 + 1) | API |
| E-84 | 2.14 | Draft delete | A draft with attachments deletes cleanly | XT T9 draft in the interview class (tutor@'s) with 2 attachments; `admin@` deletes it in the UI | 200, `removedObjects 2`, objects 0, row gone | D |
| E-85 | 2.14, 2.11 | Removed from class | Files stay stored but hidden; nobody adds or removes (XR, run last in this phase) | Clean start. Aarav: 1 file on `$UPLOAD` in progress (FX); `reset_work $FRACQ`, Aarav hands in `$FRACQ` with 1 file (FY). Save tokens for STU and PAR. Apply XR (remove Aarav from maths in the class page UI). Then as STU: views for both; `get`/`sign` FX, FY; `up` own folder; **`student_remove_file` FX**; `del` FX path. As PAR: views; `sign` FY. As TUT: `sign` FY; `rows`. `nobj` both | STU and PAR: no data, no URL, upload refused. **`student_remove_file` FX must be refused** (03 §2.4: removed → add/remove "nobody"; AC-2.14 "stay stored"). If it succeeds, raise a bug (major: the file is deleted, not kept). TUT still sees FY (submitted; §2.4 "as above"). Objects and rows unchanged. Restore XR; STU sees FX again; `reset_work` both | API, D |
| E-86 | 2.11, 2.12 | App's link | The link the app makes lasts 60 s and downloads | As `student@` (own file) and `tutor@` (submitted file): capture the `POST **/storage/v1/object/sign/**` request body and response; click Download; take the `GET` to `/object/sign/…` response headers | Request body `{"expiresIn":60}` **from the app** (the script E-06 checks its own call, so this is the app's proof). Token `exp − iat` = **60**. URL has `download=<name>`. Response 200, `Content-Disposition: attachment; filename=…` (for the non-ASCII name, a `filename*=UTF-8''…` or equivalent that the browser saves correctly), `Content-Type` = stored type; record `X-Content-Type-Options` | D |
| E-87 | 2.11 | Expiry | Links expire | `st.mjs student@local.test sign <own path>` → URL; `fetch` at +50 s and +62 s. Sign another, then delete the object's assignment (XT) and fetch it | +50 s: 200. +62 s: refused (400 with an expiry message). Deleted object: 400/404 | API |
| E-88 | 2.11 | Lifetime set by the caller | Direct API with a long lifetime | As STU on own file: `sign <path> 604800`; as TUT on a submitted file: same. As ISL on Aarav's file: `sign <path> 604800` | **Pass if** ISL is refused (no URL) and the STU and TUT `life` values are recorded. A long lifetime is known non-bug 15 (ruling b; Security R5 accepted); AC-2.11 is met by E-86 | API |
| E-89 | 2.12 | Type spoofing | An HTML page stored as a "PDF" is still only a download | As STU: `up <path>.pdf $SCR/files/page.html application/pdf` + register `report.pdf`. Download it in the browser from the student page (dialog listener); also open the signed URL in a new tab directly. As STU: `up <p2>.pdf :4096 image/png` + register | Stored and registered (the browser and DB check the declared type; see Security). Download: response `Content-Type: application/pdf`, `Content-Disposition: attachment`; 0 dialogs; the page isn't rendered on our origin (the signed URL is on `127.0.0.1:55321`, hosted `*.supabase.co`). `.pdf` path with `image/png`: record whether register accepts it (`check_work_file` checks only the type, so it will). Both recorded for Security | API, D |
| E-90 | 2.4, carry-over 3 | Parallel API | Soft cap lets parallel uploads through; register caps at 5 | Clean start. As STU, `Promise.all` 6 uploads into own folder (a scratch script using `st.mjs`'s request). Register every stored one, one at a time. `student_assignment` JSON. Reload the student page; Remove each "Upload didn’t finish" row | Record N stored (non-bug 2; the Developer saw 6). Registered **exactly 5**; the rest `too_many_files`; `unfinishedUploads` length **N − 5**; the page shows N − 5 unfinished rows with Remove, each removable; objects end at 5 | API, D |
| E-91 | 2.4 | Two tabs | Two tabs each add 3 files at the same moment | Clean start. Tabs A and B on the student page; `Promise.all` of both `setInputFiles` (3 PDFs each) | Registered **≤ 5** (`rows`); every file not registered shows a message on its row (`You can add up to 5 files.` or the `fileNotAllowed` text), never "Uploaded". After reload: rows ≤ 5, any extras listed as unfinished | D |
| E-92 | 2.1 | Staff in parallel | Tutor and admin attach 3 each at once | XT T10. `Promise.all` of 3 tutor uploads+registers and 3 admin (aal2) uploads+registers | Attachment rows **≤ 5**; refusals are `too_many_files` or `"403"`; delete T10 through the function | API |
| E-93 | 2.6 | Hand-in race | A submit racing with uploads never leaves a file registered after hand-in | 5 trials, each on a clean start with 1 file: fire 3 upload+register chains and `student_submit` together. After each: `res`; the `max(created_at) <= submitted_at` query from E-63. **Last step: restore XA–XD** (fixture table) | Every trial: `submitted`; query `t`; any refused register is `already_submitted`. Leftover unregistered objects recorded (non-bug 3). After restore: no `e2e-item2-%` profiles; Isla/Leo consent columns null; profile and guardian counts equal the snapshot | API, SQL |

### Phase 10 — UI at phone and desktop sizes (D)

| ID | AC | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-94 | 2.15, 2.12 | Layout | New screens at 360, 375 and 1280, light and dark | Build the states with the steps above, then capture each at 360 × 780 (touch, 2×), 375 × 812 and 1280 × 800, light then dark: (1) tutor assignment page with 5 attachments incl. the long and HTML names; (2) the create dialog with the File hand-in switch; (3) `$UPLOAD` submissions list with the Files column; (4) tutor submission page with 3 files and the Mark field; (5) student file hand-in, empty; (6) student with 3 files, one refusal row, one "Uploading…" (throttled) and one unfinished row; (7) the Hand in confirm dialog; (8) student handed in; (9) student online `$FRACQ` with the files card; (10) student paper `$FRACP` with an attachment; (11) parent page with files handed in. Screenshots `$EVD/<n>-<w>-<theme>.png` | On every capture: overflow **0** (long names wrap); exactly 1 `h1`; 0 console errors; Add files, Hand in, Download, Remove, Return and the Mark field within the viewport width and reachable by scrolling; dialog fits at 360. Non-bug 1 (DEV badge) not raised. Looks: **Saurabh judges** (S2) | D |

### Phase 11 — production build (P)

| ID | AC | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-95 | Smoke | Page sweep | Every sitemap URL at 375 and 1280 | As item 3 E-70 | Every URL **200**; 0 console errors; overflow 0; 1 `h1`; robots meta 0 on production pages; URL count recorded | P |
| E-96 | Regr. | 404 / robots | One robots meta (BUG-1) | `curl -s localhost:4173/does-not-exist \| grep -c 'name="robots"'`; same for `/subscribed` | Each **1**; 404 status 404 | P |
| E-97 | B17 | Privacy | Uploaded-work sentence in the built page | `grep -c 'Only the student can see a file until they hand it in' apps/web/build/client/privacy/index.html`; `grep -c 'Photos are shrunk in the browser before upload, which also removes location data' …`; `pnpm --filter web exec vitest run src/routes/privacy.test.tsx` | Both **1**; test passes. Item 3's sentences still present. Wording approval: Saurabh (S3) | P |
| E-98 | 2.11 | Headers and CSP | Portal pages stay private; hosted uploads are allowed by the CSP | `curl -sI localhost:4173/portal/student/assignments/x`; `curl -sI localhost:4173/portal/assignments/x`; `jq -r '.headers[] \| .headers[] \| select(.key=="Content-Security-Policy") \| .value' apps/web/vercel.json \| tr ';' '\n' \| grep -E 'connect-src\|img-src\|form-action'` | Both 200 with `Content-Security-Policy`, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`. `connect-src` includes `https://unzjnxctkyahtmrkinyr.supabase.co` (upload, sign and register are `fetch` calls); the download is a navigation, not limited by `connect-src`. Read only: the live check is release step 5 (§4) | P, Repo |

### Phase 12 — regression and close-out (D running)

| ID | AC | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-99 | 3.1, 3.3 (regr.) | Item 3 paper return | Item 3 E-20/E-21 still pass | `$CRON_OFF`; clear Mailpit. As `tutor@`, `/portal/assignments/$MOCK`: Aarav Marked → Returned, save. `ob $MOCK`; `WORKER`; counts; subject and "no marks" check as item 3 E-21. Restore as item 3's X2 SQL; `$CRON_ON` | `ob` parent + student pending → `sent: 2`; Mailpit student 1, parent 1, tutor 0, admin 0; subjects as item 3; `42` and the feedback 0 matches. Restored to `marked`; cron `t` | D, DB |
| E-100 | 3.4 (regr.) | Item 3 link round trip | Item 3 E-22 still passes | Signed out, open each email's "View feedback" link, sign in as the right role; record final URL and `h1`. Then signed in as `parent@` open the student's link, and as `tutor@` the parent's | Signed out → `/portal/login?next=…`; after sign-in exactly the assignment pages with title and mark; wrong roles: no data; 0 console errors on every leg | D |
| E-101 | Regr. (item 3 E-110) | Wrong roles, strict | Family pages refuse wrong roles without refused calls, incl. the file hand-in | Signed in, fresh tab each: `parent@` on `/portal/student/assignments/$UPLOAD` and `…/$WORD`; `tutor@` on `/portal/parent/children/$AARAV/assignments/$UPLOAD`; `student@` on the same parent URL. Then the right roles on their own URLs. Record `/rest/v1/rpc/` and `/storage/v1/` responses with status, and console errors | Wrong roles: "You don't have access to this page"; **0 refused RPCs**, 0 Storage calls; **0 console errors**. Right roles: page with title, Attachments card, files where expected; every RPC and Storage response 2xx; 0 console errors. Read strictly: one 4xx or one console error on one leg fails | D |
| E-102 | Regr. | Online and paper as before | Existing assignments still work | As `student@`: `$WORD` (waiting for marking), `$PATT` (returned: marks and feedback), `$FRACQ` (to do: save one answer, reload, it's kept; then `reset_work $FRACQ`), `$FRACP` (paper note). As `parent@`: Aarav → `$PATT`; Noah → `$PERS`. As `tutor@`: `/portal/assignments/$MOCK` (paper results list: set Isla's status to Marked with a mark, save, then put it back to `submitted` via SQL); create an online draft with 1 question and publish it (read the confirm text), and a paper assignment (publish, read its text); delete both in the UI (through the function) | Each page loads with seed data; family wording as before; answers save. Online confirm "…can start answering. Questions can’t be changed after this."; paper "Every student in … and their parents will see it."; both deletes 200 through `assignment-files`. 0 console errors on every leg. Isla's mock result back to `submitted` | D |
| E-103 | Smoke | Sign-in | Every seeded role signs in; inactive refused | `admin@`, `newadmin@`, `tutor@`, `student@`, `parent@` at `/portal/login`, then reload; `inactive@local.test` | Each lands on its home (`newadmin@` → two-step set-up); still signed in after reload; inactive: "Email or password is incorrect.", no session; 0 console errors | D |
| E-104 | Regr. | E2E | Full E2E suite, then hygiene | `git -C ~/dev/work/aj_classes-e2e log --oneline -1`; `cd ~/dev/work/aj_classes-e2e && pnpm test`; then `q "select count(*) from public.posts where title like 'e2e-%'"`, same for `public.enquiries` and `public.profiles` (`email like 'e2e-%'`), and `public.assignments where title like 'e2e-item2-%'` | **9 passed, 0 failed** (05 §2 ran 9/9). A timing-only failure is re-run once and written up as an E2E-repo issue. All counts **0** | D, SQL |
| E-105 | DoD | Final check | DB and function suites once more after all fixtures | `pnpm db:test && pnpm test:functions` | Same counts as E-05, 0 failed; `nobj ''` = 0 afterwards; cron `t` | DB |
| E-106 | Close-out | State | End state equals the start snapshot | Re-run E-02 step 3 into `$SCR/snapshot-end.txt`; `diff` the two; `nobj ''`; `q "select count(*) from public.assignment_files"`; `q "select due_on - current_date from public.assignments where id='$UPLOAD'"`; `q "select count(*) from public.enrolments where class_id='$MATHS'"`; `git status --porcelain` | No diff except more `outbox_sent` rows from cases that send (record the number); objects **0**; files **0**; due **5**; maths enrolments as the snapshot; `git status` clean apart from the TSR and evidence files | SQL, Repo |

### Fix cases (review-5-item-2 and 06-security-item-2; E-107 onwards)

These test the fix commits `1a62f44`..`a36e1bb`. Each row says which phase it runs in. Every
browser leg counts console errors as above.

| ID | AC / finding | Area | Case | Steps | Expected (measurable) | Mode |
|---|---|---|---|---|---|---|
| E-107 | 2.5 / review-5 #1 (`1a62f44`) | Transparent PNG | A transparent picture is stored on white, not black (phase 6, after E-58) | Clean start. As `student@` pick `$SCR/files/clear.png` (800 × 600, fully transparent). Download the stored file; in Chromium draw it on a canvas and read `getImageData` at (0, 0) and at the centre | Stored `image/jpeg` named `clear.jpg`; at both points every channel (R, G, B) **≥ 250** | D |
| E-108 | 2.11 / review-5 #2 (`7ff4736`) | Error per operation | Download of a vanished file; Remove refused after hand-in (phase 5, after E-50) | (a) Clean start; STU adds `worksheet.pdf`; `st.mjs service del <its path>` (row stays); click Download. (b) Clean start; STU adds 1 file and has 1 unfinished upload (API, as E-50); load the page; hand in **through the API** (`student_submit`); without reloading, click Remove on the unfinished row and confirm. Then `reset_work $UPLOAD` | (a) "We couldn't find that. It may have been removed, or you may not have access." (`notFound`), **not** the `fileNotAllowed` text. (b) "You don't have permission to do that." (`notAllowed`); the object stays (`nobj` unchanged) | D, API |
| E-109 | 2.14 / review-5 #3 (`a8add27`) | Delete warning | The delete dialog says files go too (phase 9, with E-81) | Open the delete dialog (don't confirm, except for the temp ones) on: a file hand-in (T6 in E-81), an online draft and a paper assignment (the E-102 temps) | Dialog text on all three contains exactly "It will be removed with all its marks and feedback, its attachments and every file students handed in. This cannot be undone." | D |
| E-110 | 2.6 / review-5 #4 (`7a90c98`) | Hand in while uploading | File hand-in and online work (phase 7, after E-63) | Throttle `**/storage/v1/object/assignment-files/**` POSTs by 4 s. (1) `$UPLOAD`, clean start, 1 file present: pick a second; read Hand in during "Uploading…" and after "Uploaded"; `nobj $UPLOAD/` vs `rows`. (2) `reset_work $FRACQ`; on `$FRACQ` answer every question, pick a file; read Hand in during "Uploading…" and after "Uploaded"; then count unregistered objects for `$FRACQ` (E-63's query). `reset_work $FRACQ` | (1) Disabled during, enabled after; `nobj` = rows. (2) **Disabled** during the upload, enabled after (`562b4cb`, R2-5: `OnlineWorkForm` passes `filesBusy` to `SolveForm`); unregistered objects **0** | D, SQL |
| E-111 | 2.14 / review-5 #5 (`58267fd`) | Delete order | A refused delete never touches Storage (phase 9, after E-82) | During E-82, run `nobj <T7>/` after **each** refused caller. Repo: `grep -n "serviceClient()\|if (!deleted.data)" supabase/functions/assignment-files/index.ts`; `git diff 2cf8598 a36e1bb -- docs/decisions/0003-assignment-files-storage.md` | Count unchanged after every refused caller. The `serviceClient()` line number is **after** the `if (!deleted.data)` line; the ADR-0003 amendment describes listing after the delete | API, Repo |
| E-112 | 2.12 / security S1(a) (`54e65d1`) | Unsafe names (API) | The database refuses control, bidi and slash characters (phase 3, after E-20) | As STU, upload fresh objects and register each with a display name containing one of: RLO `‮`, BEL `\u0007`, NEL `\u0085`, DEL `\u007F`, RLM `‏`, LRI `⁦`, `/`, `\`. Then `Aarav’s working – Q1 ✓.pdf` and `👩‍🏫 notes.pdf`. Then as `tutor@` `staff_register_attachment` with `answers‮gnp.pdf`. Clean up every object and row | Each unsafe name → `invalid_input`, nothing registered; both allowed names → OK; staff RLO name → `invalid_input`. After clean-up objects back to the E-20 count | API |
| E-113 | 2.12 / security S1(a) | Unsafe names (browser) | Refused before upload (phase 5, after E-49) | As `student@` on `$UPLOAD` and as `tutor@` on a temp assignment's Attachments: `setInputFiles` with `answers‮gnp.pdf` and `a\\b.pdf` (§1 note) | Each row shows exactly "This file’s name has characters we can’t use (such as / or hidden formatting). Rename it, then add it again." (`WORK_FILES.errors.unsafeName`); **0 Storage POSTs**; objects 0 | D |
| E-114 | 2.12 / security S1(b) (`7ff4736`) | Download name by stored type | The download's extension matches what's inside (phase 9, after E-86) | Register **through the API** (the browser would refuse these names or re-encode the PNG): as STU into own folder on a clean `$UPLOAD`, and as TUT as attachments on a temp assignment: a PDF named `answers.exe`, a PDF named `report`, `scan.pdf` uploaded as `image/png`, a DOCX named `essay.pdf`. Then click Download on each in the UI (STU page and the TUT page); record `suggestedFilename()`, the sign request's `download=` value and the `Content-Disposition` header | `answers.pdf`, `report.pdf`, `scan.png`, `essay.docx` in all three places, for both STU and TUT. Clean up | API, D |
| E-115 | 2.14 / security S5 (`7ff4736`) | Function logs | No paths in the logs (phase 9, after E-83) | Note the time before E-81; after E-83: `docker logs --since <time> supabase_edge_runtime_aj_classes 2>&1 \| grep -cE '/(attachments\|submissions)/'`. Repo: `grep -n "console\." supabase/functions/assignment-files/*.ts` | **0** path matches. The only `console.error` lines are `assignment-files failed` and the leftover line, which carries `leftoverObjects`, `assignmentId`, `lastFailure.name` and `lastFailure.statusCode`; no `console.log`. A real leftover can't be forced locally (Storage doesn't fail on demand), so the leftover line is checked in the code and by the `remove.ts` unit checks in E-06, not live | DB, Repo |
| E-116 | 2.11 / security S6 (`7ff4736`) | No caching | Files are stored uncached (phase 5, after E-42) | Clean start. Through the app: STU uploads a PDF and `photo-2.jpg`; TUT attaches a PDF. `q "select name, metadata->>'cacheControl' from storage.objects where bucket_id='assignment-files' and name like '$UPLOAD/%'"`. Download one; read the response's `Cache-Control` | Every app-uploaded object `max-age=0` (exclude objects made by `st.mjs`, which doesn't set it). The download has **no** `max-age=3600`. The hosted check is in go-live §7b | D, SQL |
| E-117 | 2.14 / 03 §2.4 (`b005750`) | Removed student, unregistered file | E-85 extended (phase 9, inside E-85) | Before applying XR, STU also uploads an unregistered UX to `$UPLOAD`. After XR: `student_remove_file` FX; `st.mjs student@local.test del <UX path>`. After the XR restore, as `student@` in the UI remove FX, then the "Upload didn’t finish" row (UX) | After XR: `not_found`; `200 []`; objects and rows unchanged. After the restore: both removals work (objects and rows drop by 1 each) | API, D |
| E-118 | 2.4 / 0-byte (`e178b17`) | Empty files | Empty PDF and JPEG refused before upload; API refuses too (phase 5, after E-47) | Pick `empty.pdf`, then `empty.jpg`. API: `st.mjs student@local.test up <own path>.pdf :0 application/pdf`, then `student_register_file` on it; then `del` it | Both rows show exactly "This file is empty. Check it opens, then add it again." (not `photoUnreadable` for the JPEG); **0 Storage POSTs**. API register → `file_empty`. Clean up: objects 0 | D, API |
| E-119 | B17 / security S3 (`2dcb3e1`) | Privacy wording | The updated sentences are in the built page (phase 11, with E-97) | In `apps/web/build/client/privacy/index.html`: `grep -c 'Students can upload photos, PDFs or Word documents of their work, and tutors can attach worksheets.'`; `grep -c 'PDFs and Word documents are stored as they are, including any details saved inside them'`; `grep -c 'Files are stored privately with Supabase (Sydney)'`; `grep -c 'photos or PDFs of their work'`. `pnpm --filter web exec vitest run src/routes/privacy.test.tsx` | **1**, **1**, **1**, **0**; the test passes. Approval stays Saurabh's (S3) | P |

| E-120 | 2.6 / R2-4 (`562b4cb`) | Hand in during a removal | Hand in is held while a file removal runs (phase 7, after E-110) | Clean start; STU adds 2 files on `$UPLOAD`. `page.route` delaying Storage **DELETE** requests (`**/storage/v1/object/assignment-files**`, method DELETE) by 4 s. Remove one file (confirm). While the removal runs: `expect(Hand in).toBeDisabled()`. After it finishes: `toBeEnabled()`. Then `rows`, `nobj $UPLOAD/` and E-63's unregistered-object query | Disabled during the removal, enabled once the object is gone; rows 1 = objects 1; unregistered **0** | D, SQL |
| E-121 | 2.12 / R2-6 (`2613ec1`) | Download names with dots | Only a real extension is swapped (phase 9, after E-114) | Through the API, register as STU on a clean `$UPLOAD`: a DOCX with display name `Chapter 3.2 notes`, and a PDF named `report.2026`. Download both from the UI; record `suggestedFilename()`, the sign request's `download=` and `Content-Disposition` | `Chapter 3.2 notes.docx`; `report.pdf` (a trailing 1–5 letter or digit part counts as an extension, by the rule) in all three places. Clean up | API, D |
| E-122 | 2.14 / R2-1 (`e256333`) | Failed list after delete | A failed clean-up after a successful delete is a 200 with -1, logged without paths (phase 1, with E-05/E-06) | In E-05/E-06's `test-assignment-files.mjs` output, find the failed-list checks. Note the time before E-06; afterwards `docker logs --since <time> supabase_edge_runtime_aj_classes 2>&1 \| grep 'objects left'` and `… \| grep -cE '/(attachments\|submissions)/'`. Then `q "select has_function_privilege('service_role','public.assignment_storage_objects(uuid)','execute')"` and the leftover object from that check: `nobj` for its assignment id | The script's failed-list checks are `ok`: 200 `{ok:true, data:{removedObjects:0, leftoverObjects:-1}}`, assignment row deleted. Log line `assignment-files: objects left -1 <assignmentId> …` with **0** path matches. Grant restored: **`t`**. The left-over object is cleaned by the script's `finally` (record `nobj`; `0` expected, else remove it with `st.mjs service del`) | DB |

| E-123 | 2.1, 2.3 / BUG-12 (`a318c40`) | Remove in the same visit | A file removed without reloading leaves no row (phase 7, after E-120) | (1) Student: clean start on `$UPLOAD`; add `worksheet.pdf` and `essay.docx` in the UI (both "Uploaded"); without reloading, Remove `essay.docx` (confirm). Read the "Your files" card text; `rows $UPLOAD`; `nobj $UPLOAD/`; E-63's unregistered-object query. (2) Tutor: temp file hand-in (XT); on its page add two attachments in the UI, remove one without reloading; read the Attachments card; `rows`; `nobj`. Delete the temp through the function | Both cards: **no row** with the removed name (no ghost "name · Uploaded"), the kept file still listed with Download and Remove. Student rows 1 = objects 1, unregistered 0; tutor rows 1 = objects 1. **0 app `console.error`, 0 `pageerror`** on both legs (ruling R1) | D, SQL |

---

## 3. Case count

| Area | Cases |
|---|---|
| Safety and held-branch guards (E-01 to E-04) | 4 |
| Repo checks, bundle, scope, `deploy.sh` fakes, DB objects (E-05 to E-11) | 7 |
| Fixture accounts (E-12) | 1 |
| Permission matrix: read, write, paths, register, remove, replace, deactivated, invited, drafts, after hand-in, after return, staff close-out (E-13 to E-30) | 18 |
| Tutor attachments and the file hand-in type (E-31 to E-38) | 8 |
| Student uploads: states, Try again, types, sizes, 6th file, totals, empty file, server refusals, names, unfinished, paper, online, picker (E-39 to E-54) | 16 |
| Photo compression and EXIF/GPS (E-55 to E-59) | 5 |
| Hand-in and lock (E-60 to E-66) | 7 |
| Tutor marking (E-67 to E-75) | 9 |
| Parent view (E-76 to E-78) | 3 |
| Item 3 cross-check (E-79, E-80; run straight after E-71) | 2 |
| Delete cascade, links, spoofing, parallel, removed student (E-81 to E-93) | 13 |
| UI sizes and themes (E-94) | 1 |
| Production build (E-95 to E-98) | 4 |
| Regression and close-out (E-99 to E-106) | 8 |
| Fix cases: review-5 #1–5 and security S1, S3, S5, S6, 0-byte, removed student (E-107 to E-119) | 13 |
| Round 2 fix cases: R2-4, R2-6, R2-1 (E-120 to E-122) | 3 |
| Gate round 2: BUG-12 (E-123) | 1 |
| **Total** | **123** |

**AC coverage:** 2.1 E-13/25/33/34/35/37/92 · 2.2 E-31/32/34/69/73 · 2.3 E-13/18/19/38/39/40/41/50/51/52/53/66 ·
2.4 E-20/42–48/58/90/91/118 · 2.5 E-55–59/107 · 2.6 E-26/27/52/53/60–65/93/110/120 · 2.7 E-14–16/21/22/26–29/50/53/62/76 ·
2.8 E-29/74 · 2.9 E-28/67–75 · 2.10 E-15/71/76–78 · 2.11 E-11/14–25/37/82/85–88/98/108/116 (AC-2.11's
lifetime met by E-86, ruling b) · 2.12 E-33/49/86/89/112–114/121 · 2.13 E-36/75 · 2.14 E-25/81–85/109/111/115/117/122 ·
2.15 E-43/54/94 (phone camera and iPhone HEIC: release step 5) · 2.16 E-05/07/08. B17 wording E-97/119.
Item 3 cross-check: AC-3.1/3.5 on a file hand-in E-79/80. Regression: item 3 E-20/22 → E-99/100,
E-110 → E-101; online/paper E-102; E2E E-104. Fix commits: review-5 #1–5 → E-107–111; security S1 →
E-112–114, S3 → E-119, S5 → E-115, S6 → E-116; 0-byte → E-47/118; removed student → E-85/117; round 2 R2-1 → E-122, R2-4 → E-120, R2-5 → E-110, R2-6 → E-121; gate BUG-12 → E-123 (BUG-10 → E-49, BUG-11 → E-42). Plus the
pgTAP (`assignment_files.test.sql`) and script suites inside E-05/E-06.

---

## 4. Not testable locally

| # | What | Why | Who / when |
|---|---|---|---|
| 1 | Three **real** phone photos (AC-2.5) | None exist on the team's side. The gate runs E-55 and E-59 on synthetic photos `[ASSUMPTION]` (ruling a); real photos are used only if Saurabh supplies them (S1, optional) | Saurabh, release step 5 (a real phone photo through the hosted site) |
| 2 | A phone's picker offering the camera; an iPhone HEIC photo through Safari (AC-2.15) | A phone can't reach the local stack (review-3 finding 13); only Chrome device mode here | Saurabh, release step 5 (04 §6.2), test class and student only |
| 3 | Hosted migration, bucket, Storage policies on the hosted storage-api version, deployed function | Hosted is off-limits; the local storage-api is v1.80.2 (05 §6 #2) | Saurabh, after B3, from `release/homework-file-uploads` (04 §6.2 steps 2–4) |
| 4 | The production CSP with real uploads and downloads | P can't call the local API (non-bug 9); E-98 reads the policy only | Release step 5 |
| 5 | Deno type-check of `functions/assignment-files` | Deno isn't installed; the edge runtime strips types (05 §6 #3) | CI later, or the deploy's bundling |
| 6 | Safari, Firefox, real Android/iPhone | Playwright Chromium only | Saurabh's phone check |
| 7 | Virus scanning; MIME spoofing beyond E-89 | Deferred by 01 (`[ASSUMPTION]`); Security reviews | `06-security-item-2.md` |
| 8 | Free-plan capacity ("a few hundred submissions") | Arithmetic from `docs/budget.md`, not a test; B3 is the gate | Saurabh (B3) |

## 5. ACs I think are untestable as written

1. **AC-2.5 "the test report records the stored size of three real sample photos"**: no real
   photos exist on the team's side. Ruling (a): E-55 and E-59 run on synthetic 12 MP photos under
   `[ASSUMPTION]` and are PASS or FAIL. Real photos are optional (S1) and checked again at release.
2. **AC-2.4 "an image still over 2 MB after that is refused"** in the browser: unreachable with real
   images in Chromium (worst case measured 1.74 MB at 2000 px, quality 0.8; non-bug 14). The
   browser message is unit-tested with a mock; the server refusal is E-48.
3. **AC-2.11 "Links expire; the Architect sets the lifetime"**: **closed** by ruling (b). The AC
   is met by the app asking for 60 s (E-86); the caller-chosen lifetime is known non-bug 15 (E-88).
4. **AC-2.15 "on a phone, the upload control offers the camera"** and **HEIC converted by the
   browser**: only on a real phone (§4 #2). Locally: no `capture` attribute and the `accept` list
   (E-54), and HEIC refused in Chrome (E-43).
5. **AC-2.16 "all text comes from constants"**: there's no direct test; the repo's lint rule
   (E-05) is the proof, plus E-08's TODO/`[TBC` scan.
6. **AC-2.7 "enforced by database or storage rules"** for *replace*: covered by the missing UPDATE
   policy (E-11) and the API attempts (E-22, E-27). A `copy` of a student's own file **while in
   progress** creates an unregistered extra object (E-22). That's the same as an upload, not a
   replace, so I treat it as allowed.

## 6. Watch points found while writing the plan

Closed at freeze:
1. **E-85 / E-117:** a student removed from the class could change in-progress files. Fixed in
   `b005750`; E-85 and E-117 check it.
2. **E-63 / E-110:** Hand in wasn't held back during an upload. Fixed in `7a90c98` for the file
   hand-in; E-110 records the online case.
3. **E-47 / E-118:** an empty file was called "too large". Fixed in `e178b17`.
4. **E-88:** caller-chosen link lifetime. Ruled a known non-bug (15, ruling b).

Still open, to confirm at run time (not yet a bug):
5. **E-54:** "Add files" is a `<label>` wrapping a hidden input. Whether Enter or Space opens the
   picker from the keyboard isn't covered by any test.
