// The care terms a signed-up user promoted to parent owes (20261203100000), and the updated
// policies everyone accepts once (20261208110000). Consents are no longer changed in the portal
// (Saurabh, 7 Dec 2026): a parent e-mails AJ Classes to opt out of any of them.

import { toErrorKey } from './auth-errors';
import { attempt, fail, succeed } from './result';
import { getSupabase } from './supabase.client';
import type { Result } from './types';

/** A signed-up user promoted to parent agrees to both care terms ("Before you continue"). */
export async function acceptCareTerms(agreements: {
  health: boolean;
  pickup: boolean;
}): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('accept_care_terms', {
      accepts_health_terms: agreements.health,
      accepts_pickup_terms: agreements.pickup,
    });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

/**
 * Accepts the updated Terms and Privacy Policy. The database clears the debt, stamps the Terms
 * date and, for a parent or signed-up user, turns on news, recordings, results and videos.
 */
export async function acceptPolicyUpdate(): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('accept_policy_update');
    return error ? fail(toErrorKey(error)) : succeed();
  });
}
