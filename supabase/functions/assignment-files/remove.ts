// Removes many storage objects in batches, retrying the batches that failed once (03-design
// §2.5 step 4). The Storage call is passed in, so this runs under Node in the script test too.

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
  const details = (error ?? {}) as { name?: unknown; statusCode?: unknown };
  return {
    name: typeof details.name === 'string' ? details.name : 'unknown',
    statusCode: typeof details.statusCode === 'string' ? details.statusCode : '',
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
