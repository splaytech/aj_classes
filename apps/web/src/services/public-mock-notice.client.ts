// The public "mock test is live" bar. Plain fetch to the database's REST API with the
// publishable key, like public-posts.client.ts, so public pages never load supabase-js.
// The function answers with a title and a window and nothing else, to anyone.

import { APP_CONFIG } from '@/constants';

import { hasPublicSupabaseConfig, publicSupabaseConfig } from './public-supabase-config';
import type { PublicSupabaseConfig } from './public-supabase-config';

type Fetcher = typeof fetch;

export type MockNotice = { title: string; opensAt: string; closesAt: string };

function toNotice(row: unknown): MockNotice | null {
  if (typeof row !== 'object' || row === null) return null;
  const { title, opens_at: opensAt, closes_at: closesAt } = row as Record<string, unknown>;
  if (typeof title !== 'string' || typeof opensAt !== 'string' || typeof closesAt !== 'string') {
    return null;
  }
  return { title, opensAt, closesAt };
}

/** The mock test to announce, or null. Any failure, timeout or missing config → null. */
export async function fetchMockNotice(
  config: PublicSupabaseConfig,
  fetcher: Fetcher = fetch,
): Promise<MockNotice | null> {
  if (!hasPublicSupabaseConfig(config)) return null;
  try {
    const response = await fetcher(`${config.url}${APP_CONFIG.supabase.mockNoticeRpcPath}`, {
      method: 'POST',
      headers: { apikey: config.publishableKey, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(APP_CONFIG.supabase.publicReadTimeoutMs),
      cache: 'no-store', // a test released a minute ago must show on the next page load
    });
    if (!response.ok) return null;
    const rows: unknown = await response.json();
    return Array.isArray(rows) ? toNotice(rows[0]) : null;
  } catch {
    return null; // offline, timed out or bad JSON: no bar
  }
}

// One check per page load. A full page load starts a new module, so a test released or
// withdrawn shows on the next load with no rebuild.
let noticeCheck: Promise<MockNotice | null> | null = null;

export function getMockNotice(): Promise<MockNotice | null> {
  noticeCheck ??= fetchMockNotice(publicSupabaseConfig());
  return noticeCheck;
}
