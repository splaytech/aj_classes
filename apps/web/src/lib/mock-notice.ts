// What the "mock test is live" bar says: open now (until when) or opening soon (from when).

import { MOCK_NOTICE } from '@/constants';
import type { MockNotice } from '@/services';

import { formatMelbourneWhen } from './melbourne-time';

export type MockNoticeText = { heading: string; detail: string };

export function isOpenNow(notice: MockNotice, now: Date): boolean {
  return new Date(notice.opensAt) <= now;
}

export function describeMockNotice(notice: MockNotice, now: Date): MockNoticeText {
  if (isOpenNow(notice, now)) {
    const closes = `${MOCK_NOTICE.closes} ${formatMelbourneWhen(notice.closesAt)}`;
    return { heading: MOCK_NOTICE.openHeading, detail: `${notice.title} · ${closes}` };
  }
  return {
    heading: `${MOCK_NOTICE.opensHeading} ${formatMelbourneWhen(notice.opensAt)}`,
    detail: notice.title,
  };
}
