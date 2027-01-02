// The shared-secret check for pg_cron's calls (design 03 §3.4.1). No default secret: if
// NOTIFY_WORKER_SECRET is unset or empty, every request is refused (§0.3). Constant-time compare,
// so response timing doesn't reveal how much of a guess was right.

import { timingSafeEqual } from 'node:crypto';

import { isHostedProject } from './email/config.ts';

// Must match NOTIFY_WORKER_SECRET in supabase/config.toml [edge_runtime.secrets] (local only).
export const LOCAL_WORKER_SECRET = 'local-notify-secret';

export function secretMatches(given: string | null, expected: string | undefined): boolean {
  if (!expected || !given) return false;
  const givenBytes = new TextEncoder().encode(given);
  const expectedBytes = new TextEncoder().encode(expected);
  if (givenBytes.length !== expectedBytes.length) return false;
  return timingSafeEqual(givenBytes, expectedBytes);
}

/** The right secret, and on the hosted project never the local one, which is public in the repo. */
export function isWorkerCall(
  given: string | null,
  expected: string | undefined,
  supabaseUrl: string | undefined,
): boolean {
  if (isHostedProject(supabaseUrl) && expected === LOCAL_WORKER_SECRET) return false;
  return secretMatches(given, expected);
}
