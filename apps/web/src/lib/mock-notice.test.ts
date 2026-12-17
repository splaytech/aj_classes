import { describe, expect, it } from 'vitest';

import { describeMockNotice } from './mock-notice';

const NOTICE = {
  title: 'Year 7 Mock Test',
  opensAt: '2027-01-01T05:00:00Z', // Fri 1 Jan, 4:00 pm Melbourne
  closesAt: '2027-01-04T12:59:00Z', // Mon 4 Jan, 11:59 pm Melbourne
};

describe('describeMockNotice', () => {
  it('says the test is open and when it closes once it has opened', () => {
    expect(describeMockNotice(NOTICE, new Date('2027-01-02T00:00:00Z'))).toEqual({
      heading: 'Mock test open now',
      detail: 'Year 7 Mock Test · Closes Monday 4 Jan, 11:59 pm',
    });
  });

  it('says when it opens before it has opened', () => {
    expect(describeMockNotice(NOTICE, new Date('2026-12-30T00:00:00Z'))).toEqual({
      heading: 'Mock test opens Friday 1 Jan, 4:00 pm',
      detail: 'Year 7 Mock Test',
    });
  });
});
