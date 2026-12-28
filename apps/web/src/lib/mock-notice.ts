// What the "mock test is live" bar says: open now (until when, if it closes) or opening soon (from
// when). Tests of one type that are open together share the bar.

import { MOCK_NOTICE, mockTestTypeRule } from '@/constants';
import type { MockNotice } from '@/services';

import { formatMelbourneWhen } from './melbourne-time';

export type MockAnnouncement = {
  heading: string;
  detail: string;
  fee: string;
  /** What the clock counts to; null shows no clock. */
  countdown: { to: 'opens' | 'closes'; until: string } | null;
};

function isOpenNow(notice: MockNotice, now: Date): boolean {
  return new Date(notice.opensAt) <= now;
}

/** The first test, and the others of its type with the same window. */
function announcedTogether(first: MockNotice, notices: MockNotice[], now: Date): MockNotice[] {
  return notices.filter(
    (notice) =>
      notice.stream === first.stream &&
      notice.closesAt === first.closesAt &&
      (notice.opensAt === first.opensAt || (isOpenNow(notice, now) && isOpenNow(first, now))),
  );
}

export function describeMockNotices(notices: MockNotice[], now: Date): MockAnnouncement | null {
  const first = notices[0];
  if (!first) return null;
  const together = announcedTogether(first, notices, now);
  const titles = together.map((notice) => notice.title).join(MOCK_NOTICE.separator);
  const { fee } = mockTestTypeRule(first.stream);

  if (!isOpenNow(first, now)) {
    return {
      heading: `${MOCK_NOTICE.opensHeading(together.length)} ${formatMelbourneWhen(first.opensAt)}`,
      detail: titles,
      fee,
      countdown: { to: 'opens', until: first.opensAt },
    };
  }
  const heading = MOCK_NOTICE.openHeading(together.length);
  if (!first.closesAt) return { heading, detail: titles, fee, countdown: null };
  const closes = `${MOCK_NOTICE.closes} ${formatMelbourneWhen(first.closesAt)}`;
  return {
    heading,
    detail: `${titles}${MOCK_NOTICE.separator}${closes}`,
    fee,
    countdown: { to: 'closes', until: first.closesAt },
  };
}
