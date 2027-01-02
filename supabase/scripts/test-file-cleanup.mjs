// End-to-end test of the nightly homework file clean-up (ADR-0013) against the LOCAL stack: real
// uploads, a deleted student, then the file-cleanup function called as pg_cron calls it.
// Run: pnpm db:start && pnpm test:functions

import { LOCAL_WORKER_SECRET, isWorkerCall } from '../functions/_shared/worker-secret.ts';
import { API, api, check, finish, serviceKey, signIn, sql } from './local-test-helpers.mjs';

const BUCKET = 'assignment-files';
const HOSTED_URL = 'https://example.supabase.co';
const LOCAL_URL = 'http://kong:8000';
const run = Date.now();

// --- Unit: who may call -----------------------------------------------------------------------
check('The right secret is let in', isWorkerCall('a-secret', 'a-secret', HOSTED_URL));
check('A wrong secret is refused', !isWorkerCall('b-secret', 'a-secret', HOSTED_URL));
check('An unset secret refuses everyone', !isWorkerCall('', '', HOSTED_URL));
check(
  'The public local secret is refused on the hosted project, accepted locally',
  !isWorkerCall(LOCAL_WORKER_SECRET, LOCAL_WORKER_SECRET, HOSTED_URL) &&
    isWorkerCall(LOCAL_WORKER_SECRET, LOCAL_WORKER_SECRET, LOCAL_URL),
);

// --- End to end -------------------------------------------------------------------------------
const cleanUp = (secret, method = 'POST') =>
  api('/functions/v1/file-cleanup', {
    method,
    body: method === 'POST' ? {} : undefined,
    headers: secret ? { 'x-notify-secret': secret } : {},
  });
const first = (output) => output.split('\n')[0];
const classId = sql(
  `select id from public.classes where name = 'Selective Entry Maths & Reasoning'`,
);
const keptStudent = sql(`select id from public.students where full_name = 'Aarav Demo'`);
const goneStudent = first(
  sql(`insert into public.students (full_name) values ('test-cleanup-${run}') returning id`),
);
const assignment = first(
  sql(
    `insert into public.assignments (class_id, title, is_file_handin, status) values ('${classId}', 'test-cleanup-${run}', true, 'published') returning id`,
  ),
);

async function store(folder) {
  const path = `${assignment}/${folder}/${crypto.randomUUID()}.pdf`;
  const response = await fetch(`${API}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/pdf',
    },
    body: Buffer.from('%PDF-1.4\n'),
  });
  if (!response.ok) throw new Error(`upload failed: ${response.status}`);
  return path;
}
async function isStored(path) {
  const response = await fetch(`${API}/storage/v1/object/${BUCKET}/${path}`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
  });
  return response.ok;
}

try {
  const worksheet = await store('attachments');
  const kept = await store(`submissions/${keptStudent}`);
  const gone = [
    await store(`submissions/${goneStudent}`),
    await store(`submissions/${goneStudent}`),
  ];

  const early = await cleanUp(LOCAL_WORKER_SECRET);
  check(
    'With everyone still on the roster the files stay',
    early.status === 200 && (await isStored(gone[0])) && (await isStored(gone[1])),
    JSON.stringify(early.json),
  );

  sql(`delete from public.students where id = '${goneStudent}'`);

  const tutor = (await signIn('tutor@local.test')).access_token;
  const refusals = [
    await cleanUp(null),
    await cleanUp('wrong'),
    await api('/functions/v1/file-cleanup', { body: {}, token: tutor }),
  ];
  check(
    'No secret, a wrong secret or a tutor’s session → 401',
    refusals.every((refusal) => refusal.status === 401),
    JSON.stringify(refusals.map((refusal) => refusal.status)),
  );
  const get = await cleanUp(LOCAL_WORKER_SECRET, 'GET');
  check('GET → 405', get.status === 405, String(get.status));
  check('The refused calls removed nothing', await isStored(gone[0]));

  const cleaned = await cleanUp(LOCAL_WORKER_SECRET);
  check(
    'The clean-up removes the deleted student’s files',
    cleaned.status === 200 &&
      cleaned.json?.data?.removedObjects === 2 &&
      cleaned.json.data.leftoverObjects === 0 &&
      !(await isStored(gone[0])) &&
      !(await isStored(gone[1])),
    JSON.stringify(cleaned.json),
  );
  check(
    'Another student’s file and the worksheet stay',
    (await isStored(kept)) && (await isStored(worksheet)),
  );

  const again = await cleanUp(LOCAL_WORKER_SECRET);
  check(
    'Running it again finds nothing',
    again.json?.data?.removedObjects === 0,
    JSON.stringify(again.json),
  );

  sql(`delete from public.assignments where id = '${assignment}'`);
  const afterAssignment = await cleanUp(LOCAL_WORKER_SECRET);
  check(
    'Files of an assignment deleted in the database go too',
    afterAssignment.json?.data?.removedObjects === 2 &&
      !(await isStored(kept)) &&
      !(await isStored(worksheet)),
    JSON.stringify(afterAssignment.json),
  );
} finally {
  sql(`delete from public.assignments where id = '${assignment}'`);
  sql(`delete from public.students where id = '${goneStudent}'`);
  sql(
    `set storage.allow_delete_query = 'true'; delete from storage.objects where bucket_id = '${BUCKET}' and name like '${assignment}/%'`,
  );
}

finish();
