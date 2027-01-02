// What the "mock tests are live" bar says: live now, or opening soon (from when). It never names
// the tests.

import { MOCK_NOTICE } from '@/constants';
import type { MockNotice } from '@/services';

import { formatMelbourneWhen } from './melbourne-time';

export type MockAnnouncement = {
  heading: string;
  detail: string;
  /** What the clock counts down to; null once a test is live. */
  opensAt: string | null;
};

/** True while at least one test can be taken. */
export function isMockTestLive(notices: MockNotice[], now: Date): boolean {
  return notices.some((notice) => new Date(notice.opensAt) <= now);
}

export function describeMockNotices(notices: MockNotice[], now: Date): MockAnnouncement | null {
  const [soonest] = notices
    .map((notice) => notice.opensAt)
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  if (!soonest) return null;

  if (new Date(soonest) <= now) {
    return { heading: MOCK_NOTICE.liveHeading, detail: MOCK_NOTICE.liveDetail, opensAt: null };
  }
  return {
    heading: MOCK_NOTICE.opensHeading(formatMelbourneWhen(soonest)),
    detail: MOCK_NOTICE.opensDetail,
    opensAt: soonest,
  };
}
