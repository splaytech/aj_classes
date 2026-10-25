// Removes many storage objects in batches, retrying the batches that failed once (03-design
// §2.5 step 4). The Storage call is passed in, so this runs under Node in the script test too.

export const BATCH_SIZE = 100;

/** Removes one batch; resolves to how many objects Storage removed, or throws. */
export type RemoveBatch = (paths: string[]) => Promise<number>;

export function inBatches(paths: string[], size = BATCH_SIZE): string[][] {
  const batches: string[][] = [];
  for (let start = 0; start < paths.length; start += size) {
    batches.push(paths.slice(start, start + size));
  }
  return batches;
}

async function tryBatch(batch: string[], removeBatch: RemoveBatch): Promise<boolean> {
  try {
    await removeBatch(batch);
    return true;
  } catch {
    return false;
  }
}

/** Every path removed, or as many as Storage allowed after one retry. */
export async function removeObjects(
  paths: string[],
  removeBatch: RemoveBatch,
): Promise<{ removedObjects: number; leftoverObjects: number }> {
  let leftover = 0;
  for (const batch of inBatches(paths)) {
    if (await tryBatch(batch, removeBatch)) continue;
    if (await tryBatch(batch, removeBatch)) continue;
    leftover += batch.length;
  }
  return { removedObjects: paths.length - leftover, leftoverObjects: leftover };
}
