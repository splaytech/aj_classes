// End-to-end test of homework files (item 2, 03-design §2.10) against the LOCAL stack: the real
// Storage API, the register RPCs and the assignment-files edge function. Starts with Node unit
// checks of the function's batch removal. Run: pnpm db:start && pnpm test:functions
//
// It works on its own published file hand-in in the seeded maths class, made at the start and
// deleted at the end through the edge function, so the seed's demo work is left as it was.

import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

import {
  BATCH_SIZE,
  LEFTOVER_UNKNOWN,
  cleanUpAfterDelete,
  inBatches,
  removeObjects,
} from '../functions/assignment-files/remove.ts';
import { API, adminTwoStepToken, api, check, finish, signIn, sql } from './local-test-helpers.mjs';

const BUCKET = 'assignment-files';
const MB = 1024 * 1024;
const run = Date.now();

// --- Unit: batch removal ------------------------------------------------------------------
{
  const paths = Array.from({ length: 250 }, (_, index) => `a/${index}.pdf`);
  check(
    'Batches of 100',
    inBatches(paths)
      .map((batch) => batch.length)
      .join(',') === '100,100,50' && BATCH_SIZE === 100,
  );

  let calls = 0;
  const flakyOnce = async (batch) => {
    calls += 1;
    if (calls === 2) throw new Error('storage hiccup');
    return batch.length;
  };
  const once = await removeObjects(paths, flakyOnce);
  check(
    'A batch that fails once is retried and removed',
    once.removedObjects === 250 &&
      once.leftoverObjects === 0 &&
      once.lastFailure === null &&
      calls === 4,
    JSON.stringify({ ...once, calls }),
  );

  calls = 0;
  const alwaysFailsFirst = async (batch) => {
    calls += 1;
    if (batch[0] === 'a/0.pdf') {
      throw Object.assign(new Error(`down ${batch[0]}`), {
        name: 'StorageApiError',
        statusCode: '503',
      });
    }
    return batch.length;
  };
  const twice = await removeObjects(paths, alwaysFailsFirst);
  check(
    'A batch that fails twice is counted as left over, the rest still go',
    twice.removedObjects === 150 && twice.leftoverObjects === 100 && calls === 4,
    JSON.stringify({ ...twice, calls }),
  );
  check(
    'The failure is reported by name and status code only, never a path (S5)',
    JSON.stringify(twice.lastFailure) ===
      JSON.stringify({ name: 'StorageApiError', statusCode: '503' }),
    JSON.stringify(twice.lastFailure),
  );
}

{
  // After a successful delete, a failed list is logged and reported, never a 500 (review round 2).
  const logged = [];
  const failedList = await cleanUpAfterDelete(
    'a1',
    async () => {
      throw Object.assign(new Error('permission denied for a/secret/path.pdf'), {
        name: 'PostgrestError',
        code: '42501',
      });
    },
    async () => 0,
    (...entry) => logged.push(entry),
  );
  check(
    'A failed list after the delete reports 0 removed and an unknown leftover (-1)',
    failedList.removedObjects === 0 &&
      failedList.leftoverObjects === LEFTOVER_UNKNOWN &&
      LEFTOVER_UNKNOWN === -1,
    JSON.stringify(failedList),
  );
  check(
    'It logs the count, the assignment id and the error name and code, never a path',
    JSON.stringify(logged) ===
      JSON.stringify([[-1, 'a1', { name: 'PostgrestError', statusCode: '42501' }]]),
    JSON.stringify(logged),
  );

  const quiet = [];
  const clean = await cleanUpAfterDelete(
    'a2',
    async () => ['a2/x.pdf'],
    async (batch) => batch.length,
    (...entry) => quiet.push(entry),
  );
  check(
    'A clean removal logs nothing',
    clean.removedObjects === 1 && clean.leftoverObjects === 0 && quiet.length === 0,
  );
}

// --- Set-up ---------------------------------------------------------------------------------
const student = (await signIn('student@local.test')).access_token;
const tutor = (await signIn('tutor@local.test')).access_token;
const admin = await adminTwoStepToken();
const studentId = sql(`select id from public.students where full_name = 'Aarav Demo'`);
const classId = sql(
  `select id from public.classes where name = 'Selective Entry Maths & Reasoning'`,
);
const assignmentId = sql(
  `insert into public.assignments (class_id, title, max_mark, is_file_handin, status) values ('${classId}', 'test-files-${run}', 20, true, 'published') returning id`,
).split('\n')[0];
const submissions = `${assignmentId}/submissions/${studentId}`;
const attachments = `${assignmentId}/attachments`;
const objectCount = (prefix = `${assignmentId}/`) =>
  Number(
    sql(
      `select count(*) from storage.objects where bucket_id = '${BUCKET}' and name like '${prefix}%'`,
    ),
  );

const { PUBLISHABLE_KEY } = JSON.parse(execSync('supabase status -o json', { encoding: 'utf8' }));

/** Raw Storage REST upload, as supabase-js sends it. */
async function upload(token, path, bytes, type) {
  const response = await fetch(`${API}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: {
      apikey: PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': type,
      'x-upsert': 'false',
    },
    body: bytes,
  });
  const text = await response.text();
  return { status: response.status, json: text ? JSON.parse(text) : null };
}

async function removeObject(token, path) {
  const response = await fetch(`${API}/storage/v1/object/${BUCKET}`, {
    method: 'DELETE',
    headers: {
      apikey: PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prefixes: [path] }),
  });
  return response.json();
}

const rpc = (name, body, token) => api(`/rest/v1/rpc/${name}`, { body, token });
const register = (path, name, token = student) =>
  rpc(
    'student_register_file',
    { target_assignment: assignmentId, object_path: path, display_name: name },
    token,
  );
const newPath = (folder, extension) => `${folder}/${crypto.randomUUID()}.${extension}`;
const pdfBytes = (size = 2048) => Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(size)]);
const deleteAssignment = (token, id = assignmentId) =>
  api('/functions/v1/assignment-files', {
    body: { action: 'delete-assignment', assignmentId: id },
    token,
  });

try {
  // --- AC-2.4 The real API refuses a wrong type and an over-size file --------------------------
  const html = await upload(
    student,
    newPath(submissions, 'pdf'),
    Buffer.from('<html></html>'),
    'text/html',
  );
  check(
    'A web page is refused: HTTP 400, body statusCode "415"',
    html.status === 400 && html.json?.statusCode === '415',
    JSON.stringify(html),
  );
  const big = await upload(
    student,
    newPath(submissions, 'pdf'),
    pdfBytes(11 * MB),
    'application/pdf',
  );
  check(
    'An 11 MB PDF is refused: HTTP 400, body statusCode "413"',
    big.status === 400 && big.json?.statusCode === '413',
    JSON.stringify(big),
  );
  check('Nothing was stored for the refused uploads', objectCount() === 0);

  // The web service maps the body's statusCode (review-3 finding 8): prove supabase-js passes it on.
  const webRequire = createRequire(new URL('../../apps/web/package.json', import.meta.url));
  const { createClient } = webRequire('@supabase/supabase-js');
  const client = createClient(API, PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${student}` } },
  });
  const viaClient = await client.storage
    .from(BUCKET)
    .upload(newPath(submissions, 'pdf'), new Blob(['<html>'], { type: 'text/html' }), {
      contentType: 'text/html',
      upsert: false,
    });
  check(
    'supabase-js reports the refusal with statusCode "415"',
    viaClient.error?.statusCode === '415',
    JSON.stringify(viaClient.error),
  );

  // --- AC-2.3 / AC-2.11 / AC-2.12 Upload, register, read rules, signed links ------------------
  const firstPath = newPath(submissions, 'pdf');
  const first = await upload(student, firstPath, pdfBytes(), 'application/pdf');
  check(
    'The student uploads a PDF into their own folder',
    first.status === 200,
    JSON.stringify(first),
  );
  const registered = await register(firstPath, '<img src=x onerror=alert(1)>Working.pdf');
  check(
    'The student registers it',
    registered.status === 200 && registered.json === firstPath.split('/').pop().split('.')[0],
    JSON.stringify(registered),
  );
  check(
    'The first file starts the work',
    sql(
      `select status from public.assignment_results where assignment_id = '${assignmentId}' and student_id = '${studentId}'`,
    ) === 'in_progress',
  );

  const otherFolder = await upload(
    tutor,
    newPath(submissions, 'pdf'),
    pdfBytes(),
    'application/pdf',
  );
  check(
    'A tutor can’t upload into a student’s folder ("403")',
    otherFolder.status === 400 && otherFolder.json?.statusCode === '403',
    JSON.stringify(otherFolder),
  );

  const asTutor = await fetch(`${API}/storage/v1/object/authenticated/${BUCKET}/${firstPath}`, {
    headers: { apikey: PUBLISHABLE_KEY, Authorization: `Bearer ${tutor}` },
  });
  check(
    'The tutor can’t read the file while it’s in progress',
    asTutor.status !== 200,
    String(asTutor.status),
  );
  const asStudent = await fetch(`${API}/storage/v1/object/authenticated/${BUCKET}/${firstPath}`, {
    headers: { apikey: PUBLISHABLE_KEY, Authorization: `Bearer ${student}` },
  });
  check('The student can read their own file', asStudent.status === 200, String(asStudent.status));
  const asPublic = await fetch(`${API}/storage/v1/object/public/${BUCKET}/${firstPath}`);
  check('There is no public URL (AC-2.11)', asPublic.status !== 200, String(asPublic.status));

  const signed = await api(`/storage/v1/object/sign/${BUCKET}/${firstPath}`, {
    body: { expiresIn: 60 },
    token: student,
  });
  const signedUrl = signed.json?.signedURL ?? '';
  const signedToken = new URL(signedUrl, API).searchParams.get('token') ?? '';
  const claims = JSON.parse(
    Buffer.from(signedToken.split('.')[1] ?? '', 'base64url').toString() || '{}',
  );
  check(
    'The signed link lasts 60 seconds (AC-2.11)',
    claims.exp - claims.iat === 60,
    JSON.stringify(claims),
  );
  const downloaded = await fetch(
    `${API}/storage/v1${signedUrl}&download=${encodeURIComponent('<img src=x onerror=alert(1)>Working.pdf')}`,
  );
  const disposition = downloaded.headers.get('content-disposition') ?? '';
  check(
    'The file downloads as an attachment, never a page (AC-2.12)',
    downloaded.status === 200 && disposition.startsWith('attachment'),
    disposition,
  );

  // --- S6: uploaded as the web app does (cacheControl '0'), a download isn't cached for an hour
  const uncachedPath = newPath(submissions, 'pdf');
  const uncached = await client.storage
    .from(BUCKET)
    .upload(uncachedPath, new Blob([pdfBytes()], { type: 'application/pdf' }), {
      contentType: 'application/pdf',
      upsert: false,
      cacheControl: '0',
    });
  const uncachedLink = await client.storage
    .from(BUCKET)
    .createSignedUrl(uncachedPath, 60, { download: 'x.pdf' });
  const uncachedDownload = await fetch(uncachedLink.data?.signedUrl ?? '');
  const cacheControl = uncachedDownload.headers.get('cache-control') ?? '';
  // The local signed route sends no Cache-Control at all, so the stored setting is what tells
  // them apart here (a default upload stores max-age=3600). Hosted headers: a release check.
  const storedCacheControl = sql(
    `select metadata->>'cacheControl' from storage.objects where name = '${uncachedPath}'`,
  );
  check(
    'A file uploaded with cacheControl 0 is stored as max-age=0 and downloads without max-age=3600 (Security S6)',
    !uncached.error &&
      uncachedDownload.status === 200 &&
      storedCacheControl === 'max-age=0' &&
      !cacheControl.includes('max-age=3600'),
    `stored: ${storedCacheControl}; header: ${cacheControl}`,
  );
  await removeObject(student, uncachedPath);

  // --- Carry-over 3 (sequential): Storage refuses a 6th object in the folder -------------------
  const extras = [];
  for (let index = 0; index < 4; index += 1) {
    const path = newPath(submissions, 'pdf');
    const result = await upload(student, path, pdfBytes(), 'application/pdf');
    if (result.status === 200) extras.push(path);
  }
  check('Four more uploads go in (5 objects)', extras.length === 4);
  const sixth = await upload(student, newPath(submissions, 'pdf'), pdfBytes(), 'application/pdf');
  check(
    'The 6th sequential upload is refused ("403")',
    sixth.status === 400 && sixth.json?.statusCode === '403',
    JSON.stringify(sixth),
  );
  for (const path of extras) await removeObject(student, path);
  check('The student removes their unregistered uploads', objectCount(submissions) === 1);

  // --- Carry-over 3 (parallel): at most 5 register, the rest are listed as unfinished ----------
  const parallelPaths = Array.from({ length: 6 }, () => newPath(submissions, 'pdf'));
  const parallel = await Promise.all(
    parallelPaths.map((path) => upload(student, path, pdfBytes(), 'application/pdf')),
  );
  const stored = parallelPaths.filter((_, index) => parallel[index].status === 200);
  console.log(`       (parallel: ${stored.length} of 6 uploads got past the soft cap)`);
  const outcomes = [];
  for (const path of stored) outcomes.push(await register(path, 'parallel.pdf'));
  const registeredCount = 1 + outcomes.filter((outcome) => outcome.status === 200).length;
  const refused = outcomes.filter((outcome) => outcome.json?.message === 'too_many_files').length;
  check('At most 5 files register', registeredCount <= 5, String(registeredCount));
  check(
    'The rest are refused with too_many_files',
    registeredCount + refused === 1 + stored.length,
    JSON.stringify(outcomes.map((o) => o.json?.message ?? o.status)),
  );
  const view = await rpc('student_assignment', { target: assignmentId }, student);
  check(
    'student_assignment lists the extras as unfinished uploads',
    view.json?.unfinishedUploads?.length === stored.length - (registeredCount - 1),
    JSON.stringify(view.json?.unfinishedUploads?.length),
  );

  // --- AC-2.14 Delete through the edge function, orphans included -----------------------------
  const orphan = await upload(tutor, newPath(attachments, 'pdf'), pdfBytes(), 'application/pdf');
  check(
    'A tutor upload that never got registered (an orphan) is in the folder',
    orphan.status === 200,
  );
  const before = objectCount();

  const unsigned = await api('/functions/v1/assignment-files', {
    body: { action: 'delete-assignment', assignmentId },
  });
  check('No token → 401', unsigned.status === 401, String(unsigned.status));
  const badId = await deleteAssignment(tutor, 'not-a-uuid');
  check(
    'Not a UUID → 400 invalid_request',
    badId.status === 400 && badId.json?.code === 'invalid_request',
    JSON.stringify(badId),
  );
  const getMethod = await api('/functions/v1/assignment-files', { method: 'GET', token: tutor });
  check('GET → 405', getMethod.status === 405, String(getMethod.status));
  const byStudent = await deleteAssignment(student);
  check(
    'A student → not_found, nothing removed',
    byStudent.json?.code === 'not_found' && objectCount() === before,
    JSON.stringify(byStudent.json),
  );
  const byAdminWithoutTwoStep = await deleteAssignment(admin.aal1);
  check(
    'Staff who can’t manage it (admin without two-step) → not_found, nothing removed',
    byAdminWithoutTwoStep.json?.code === 'not_found' && objectCount() === before,
    JSON.stringify(byAdminWithoutTwoStep.json),
  );

  // Review round 2: the delete went through but the folder can't be listed → still a success.
  const brokenId = sql(
    `insert into public.assignments (class_id, title, is_file_handin, status) values ('${classId}', 'test-files-list-${run}', true, 'published') returning id`,
  ).split('\n')[0];
  const brokenOrphan = await upload(
    tutor,
    newPath(`${brokenId}/attachments`, 'pdf'),
    pdfBytes(),
    'application/pdf',
  );
  try {
    sql('revoke execute on function public.assignment_storage_objects(uuid) from service_role');
    const brokenList = await deleteAssignment(tutor, brokenId);
    check(
      'A delete whose clean-up can’t list the folder still succeeds, with leftoverObjects -1',
      brokenOrphan.status === 200 &&
        brokenList.status === 200 &&
        brokenList.json?.ok === true &&
        brokenList.json.data.removedObjects === 0 &&
        brokenList.json.data.leftoverObjects === -1,
      JSON.stringify(brokenList),
    );
    check(
      'The assignment is deleted anyway',
      sql(`select count(*) from public.assignments where id = '${brokenId}'`) === '0',
    );
    check('Its object is left for the sweep', objectCount(`${brokenId}/`) === 1);
  } finally {
    sql('grant execute on function public.assignment_storage_objects(uuid) to service_role');
    sql(`delete from public.assignments where id = '${brokenId}'`);
    sql(
      `set storage.allow_delete_query = 'true'; delete from storage.objects where bucket_id = '${BUCKET}' and name like '${brokenId}/%'`,
    );
  }

  const byTutor = await deleteAssignment(tutor);
  check(
    'The class tutor deletes it: every object goes, orphans included',
    byTutor.status === 200 &&
      byTutor.json?.ok === true &&
      byTutor.json.data.removedObjects === before &&
      byTutor.json.data.leftoverObjects === 0,
    JSON.stringify(byTutor.json),
  );
  check('No objects are left under the assignment', objectCount() === 0);
  check(
    'The assignment row is gone',
    sql(`select count(*) from public.assignments where id = '${assignmentId}'`) === '0',
  );
  check(
    'Its file rows went with it',
    sql(`select count(*) from public.assignment_files where assignment_id = '${assignmentId}'`) ===
      '0',
  );
} finally {
  // Only if a check above stopped half-way: the row (files cascade) and any objects, locally.
  sql(`delete from public.assignments where id = '${assignmentId}'`);
  sql(
    `set storage.allow_delete_query = 'true'; delete from storage.objects where bucket_id = '${BUCKET}' and name like '${assignmentId}/%'`,
  );
}

finish();
