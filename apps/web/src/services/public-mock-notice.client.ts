// The public "mock test is live" bar. Plain fetch to the database's REST API with the
// publishable key, like public-posts.client.ts, so public pages never load supabase-js.
// The function answers with titles, windows and types and nothing else, to anyone.

import { APP_CONFIG } from '@/constants';

import { hasPublicSupabaseConfig, publicSupabaseConfig } from './public-supabase-config';
import type { PublicSupabaseConfig } from './public-supabase-config';

type Fetcher = typeof fetch;

export type MockNotice = {
  title: string;
  opensAt: string;
  /** Null: no closing date. */
  closesAt: string | null;
  /** The type of test, which decides the fee. */
  stream: string | null;
};

function toNotice(row: unknown): MockNotice | null {
  if (typeof row !== 'object' || row === null) return null;
  const { title, opens_at, closes_at, stream } = row as Record<string, unknown>;
  if (typeof title !== 'string' || typeof opens_at !== 'string') return null;
  return {
    title,
    opensAt: opens_at,
    closesAt: typeof closes_at === 'string' ? closes_at : null,
    stream: typeof stream === 'string' ? stream : null,
  };
}

/** The mock tests open or about to open, first the one to announce. Any failure → none. */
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
