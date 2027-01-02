// assignment-files: deletes an assignment together with every file stored for it (item 2,
// AC-2.14; 03-design §2.5). The database can cascade its rows, but not Storage's objects.
// POST { action: 'delete-assignment', assignmentId } with the person's own session token.
//
// Every request: CORS for the site's origins only → POST only → signed in → the caller's own
// database rules decide whether they may see and delete the assignment. The secret key is used
// only after the caller's delete went through: to list the objects left under the assignment
// (registered or not; Storage keeps them after the rows cascade) and to remove them.

import { requireSignedIn } from '../_shared/auth.ts';
import type { Caller } from '../_shared/auth.ts';
import { serviceClient } from '../_shared/clients.ts';
import { corsHeaders } from '../_shared/cors.ts';
import { cleanUpAfterDelete } from '../_shared/remove-objects.ts';
import { fail, respond, succeed } from '../_shared/responses.ts';
import type { ActionResult } from '../_shared/responses.ts';
import { isUuid } from '../_shared/validation.ts';

const BUCKET = 'assignment-files';

async function deleteAssignment(assignmentId: string, caller: Caller): Promise<ActionResult> {
  const visible = await caller.client
    .from('assignments')
    .select('id')
    .eq('id', assignmentId)
    .maybeSingle();
  if (visible.error) throw visible.error;
  if (!visible.data) return fail('not_found');

  const deleted = await caller.client
    .from('assignments')
    .delete()
    .eq('id', assignmentId)
    .select('id')
    .maybeSingle();
  if (deleted.error) throw deleted.error;
  if (!deleted.data) return fail('not_allowed'); // refused: the secret key is never used

  // Only now the secret key: list the folder (registered or not; Storage keeps the objects after
  // the rows cascade) and remove what's there. Nothing that fails here undoes the delete.
  const service = serviceClient();
  const outcome = await cleanUpAfterDelete(
    assignmentId,
    async () => {
      const { data, error } = await service.rpc('assignment_storage_objects', {
        target_assignment: assignmentId,
      });
      if (error) throw error;
      return data as string[];
    },
    async (batch) => {
      const { data, error } = await service.storage.from(BUCKET).remove(batch);
      if (error) throw error;
      return data.length;
    },
    (count, id, failure) =>
      console.error('assignment-files: objects left', count, id, failure.name, failure.statusCode),
  );
  return succeed(outcome);
}

const ACTIONS: Record<string, (assignmentId: string, caller: Caller) => Promise<ActionResult>> = {
  'delete-assignment': deleteAssignment,
};

Deno.serve(async (request) => {
  const origin = request.headers.get('Origin');

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }
  if (request.method !== 'POST') return respond(fail('method_not_allowed'), origin, 405);

  const caller = await requireSignedIn(request);
  if (!caller) return respond(fail('not_signed_in'), origin, 401);

  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return respond(fail('invalid_request'), origin, 400);
  }

  const action = typeof input?.action === 'string' ? ACTIONS[input.action] : undefined;
  if (!action || !isUuid(input.assignmentId)) return respond(fail('invalid_request'), origin, 400);

  try {
    return respond(await action(input.assignmentId, caller), origin);
  } catch (error) {
    console.error(
      'assignment-files failed',
      input.action,
      error instanceof Error ? error.name : 'unknown',
    );
    return respond(fail('server_error'), origin, 500);
  }
});
