// Who is calling? requireSignedIn: anyone with a valid session token; the caller's own client
// then lets the database's rules decide what they may do (assignment-files). requireActiveAdmin:
// only an active admin with a two-step session (R2a design §10); the database decides
// (am_i_admin checks active + admin + aal2), so the rule lives in one place.

import { callerClient } from './clients.ts';
import type { SupabaseClient } from './clients.ts';

export type Caller = {
  id: string;
  client: SupabaseClient; // acts as the caller
};

export async function requireSignedIn(request: Request): Promise<Caller | null> {
  const authorization = request.headers.get('Authorization') ?? '';
  if (!authorization.startsWith('Bearer ')) return null;

  const client = callerClient(authorization);
  const { data: claimsData, error: claimsError } = await client.auth.getClaims(
    authorization.slice('Bearer '.length),
  );
  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) return null;

  return { id: userId, client };
}

export async function requireActiveAdmin(request: Request): Promise<Caller | null> {
  const caller = await requireSignedIn(request);
  if (!caller) return null;

  const { data: isAdmin, error } = await caller.client.rpc('am_i_admin');
  if (error || isAdmin !== true) return null;

  return caller;
}
