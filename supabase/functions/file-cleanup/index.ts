// file-cleanup: removes homework files whose student or assignment no longer exists (ADR-0013).
// The database cascades its rows, but not Storage's objects. Called only by the nightly
// pg_cron job through pg_net, with the same shared secret header as notifications. The gateway
// doesn't check a token (config.toml); the secret check is here. The database alone decides which
// files are left behind: nothing in the request is read.
//   200 ran (counts) · 405 not POST · 401 wrong or unset secret · 500 the list failed

import { serviceClient } from '../_shared/clients.ts';
import { removeObjects } from '../_shared/remove-objects.ts';
import { fail, respond, succeed } from '../_shared/responses.ts';
import { isWorkerCall } from '../_shared/worker-secret.ts';

const BUCKET = 'assignment-files';

Deno.serve(async (request) => {
  if (request.method !== 'POST') return respond(fail('method_not_allowed'), null, 405);

  const allowed = isWorkerCall(
    request.headers.get('x-notify-secret'),
    Deno.env.get('NOTIFY_WORKER_SECRET'),
    Deno.env.get('SUPABASE_URL'),
  );
  if (!allowed) return respond(fail('not_allowed'), null, 401);

  try {
    const service = serviceClient();
    const { data: paths, error } = await service.rpc('left_behind_assignment_objects');
    if (error) throw error;

    const outcome = await removeObjects(paths as string[], async (batch) => {
      const { data, error: removeError } = await service.storage.from(BUCKET).remove(batch);
      if (removeError) throw removeError;
      return data.length;
    });
    // Counts and error codes only: a path holds a student's id. Left-overs are tried tomorrow.
    console.info('file-cleanup', JSON.stringify(outcome));
    return respond(succeed(outcome), null);
  } catch (error) {
    console.error('file-cleanup failed', error instanceof Error ? error.name : 'unknown');
    return respond(fail('server_error'), null, 500);
  }
});
