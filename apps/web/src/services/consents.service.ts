// A parent's choices (invite-onboarding.md, "Consents"): read their own, and change
// them in Account → Your choices. The database checks it's an active parent changing their own.
// Also the care terms a signed-up user promoted to parent owes (20261203100000).

import { CONSENT_COLUMNS, consentsFromColumns } from '@/lib/consents';
import type { ConsentColumns } from '@/lib/consents';

import { toErrorKey } from './auth-errors';
import { attempt, fail, succeed } from './result';
import { getSupabase } from './supabase.client';
import type { Consents, Result } from './types';

export async function getMyConsents(): Promise<Result<Consents>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data: session } = await supabase.auth.getSession();
    const myId = session.session?.user.id;
    if (!myId) return fail('notAllowed');

    const { data, error } = await supabase
      .from('profiles')
      .select(CONSENT_COLUMNS)
      .eq('id', myId)
      .maybeSingle();
    if (error) return fail(toErrorKey(error));
    if (!data) return fail('notFound');
    return succeed(consentsFromColumns(data as ConsentColumns));
  });
}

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

export async function setMyConsents(consents: Consents): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('set_my_consents', {
      wants_marketing: consents.marketing,
      allows_results_publicity: consents.resultsPublicity,
      allows_video_publicity: consents.videoPublicity,
      allows_recording: consents.recording,
      allows_leaving_alone: consents.leaveAlone,
    });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}
