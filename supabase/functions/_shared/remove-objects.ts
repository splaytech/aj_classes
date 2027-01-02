// Removes many storage objects in batches, retrying the batches that failed once (03-design
// §2.5 steps 3–4), and the clean-up after an assignment's delete. Used by assignment-files and
// file-cleanup. Storage and the log are passed
// in, so this runs under Node in the script test too.

export const BATCH_SIZE = 100;

/** Removes one batch; resolves to how many objects Storage removed, or throws. */
export type RemoveBatch = (paths: string[]) => Promise<number>;

/** What went wrong last, for the log: never a path or anything a person typed. */
export type RemoveFailure = { name: string; statusCode: string };

export type RemoveOutcome = {
  removedObjects: number;
  leftoverObjects: number;
  lastFailure: RemoveFailure | null;
};

export function inBatches(paths: string[], size = BATCH_SIZE): string[][] {
  const batches: string[][] = [];
  for (let start = 0; start < paths.length; start += size) {
    batches.push(paths.slice(start, start + size));
  }
  return batches;
}

function describeFailure(error: unknown): RemoveFailure {
  // Storage errors carry statusCode; database (PostgREST) errors carry code instead.
  const details = (error ?? {}) as { name?: unknown; statusCode?: unknown; code?: unknown };
  const code = details.statusCode ?? details.code;
  return {
    name: typeof details.name === 'string' ? details.name : 'unknown',
    statusCode: typeof code === 'string' ? code : '',
  };
}

/** Null when the batch went, otherwise why it didn't. */
async function tryBatch(batch: string[], removeBatch: RemoveBatch): Promise<RemoveFailure | null> {
  try {
    await removeBatch(batch);
    return null;
  } catch (error) {
    return describeFailure(error);
  }
}

/** Every path removed, or as many as Storage allowed after one retry, with the last failure. */
export async function removeObjects(
  paths: string[],
  removeBatch: RemoveBatch,
): Promise<RemoveOutcome> {
  let leftover = 0;
  let lastFailure: RemoveFailure | null = null;
  for (const batch of inBatches(paths)) {
    if (!(await tryBatch(batch, removeBatch))) continue;
    const retried = await tryBatch(batch, removeBatch);
    if (!retried) continue;
    leftover += batch.length;
    lastFailure = retried;
  }
  return { removedObjects: paths.length - leftover, leftoverObjects: leftover, lastFailure };
}

/** leftoverObjects when the folder couldn't even be listed: how many are left isn't known. */
export const LEFTOVER_UNKNOWN = -1;

/** Logs what was left behind: never a path or anything a person typed (Security item 2, S5). */
export type LeftoverLog = (count: number, assignmentId: string, failure: RemoveFailure) => void;

/**
 * After the assignment row is deleted: list its folder and remove everything in it. The delete
 * has already happened, so nothing here fails the request; whatever is left is logged and
 * reported, and the nightly file-cleanup picks it up.
 */
export async function cleanUpAfterDelete(
  assignmentId: string,
  listObjects: () => Promise<string[]>,
  removeBatch: RemoveBatch,
  logLeftover: LeftoverLog,
): Promise<{ removedObjects: number; leftoverObjects: number }> {
  let paths: string[];
  try {
    paths = await listObjects();
  } catch (error) {
    logLeftover(LEFTOVER_UNKNOWN, assignmentId, describeFailure(error));
    return { removedObjects: 0, leftoverObjects: LEFTOVER_UNKNOWN };
  }

  const outcome = await removeObjects(paths, removeBatch);
  if (outcome.lastFailure) logLeftover(outcome.leftoverObjects, assignmentId, outcome.lastFailure);
  return { removedObjects: outcome.removedObjects, leftoverObjects: outcome.leftoverObjects };
}
