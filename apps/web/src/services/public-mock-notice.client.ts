// The public "mock test is live" bar. Plain fetch to the database's REST API with the
// publishable key, like public-posts.client.ts, so public pages never load supabase-js.
// The function answers with titles, windows and types, to anyone; the bar needs only when each
// test opens.

import { APP_CONFIG } from '@/constants';

import { hasPublicSupabaseConfig, publicSupabaseConfig } from './public-supabase-config';
import type { PublicSupabaseConfig } from './public-supabase-config';

type Fetcher = typeof fetch;

export type MockNotice = {
  opensAt: string;
};

function toNotice(row: unknown): MockNotice | null {
  if (typeof row !== 'object' || row === null) return null;
  const { opens_at } = row as Record<string, unknown>;
  return typeof opens_at === 'string' ? { opensAt: opens_at } : null;
}

/** The mock tests open or about to open. Any failure → none. */
export async function fetchMockNotices(
  config: PublicSupabaseConfig,
  fetcher: Fetcher = fetch,
): Promise<MockNotice[]> {
  if (!hasPublicSupabaseConfig(config)) return [];
  try {
    const response = await fetcher(`${config.url}${APP_CONFIG.supabase.mockNoticeRpcPath}`, {
      method: 'POST',
      headers: { apikey: config.publishableKey, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(APP_CONFIG.supabase.publicReadTimeoutMs),
      cache: 'no-store', // a test released a minute ago must show on the next page load
    });
    if (!response.ok) return [];
    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) return [];
    return rows.map(toNotice).filter((notice) => notice !== null);
  } catch {
    return []; // offline, timed out or bad JSON: no bar
  }
}

// One check per page load. A full page load starts a new module, so a test released or
// withdrawn shows on the next load with no rebuild.
let noticeCheck: Promise<MockNotice[]> | null = null;

export function getMockNotices(): Promise<MockNotice[]> {
  noticeCheck ??= fetchMockNotices(publicSupabaseConfig());
  return noticeCheck;
}
