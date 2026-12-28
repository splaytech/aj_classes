import { describe, expect, it } from 'vitest';

import { describeMockNotices } from './mock-notice';

const NOTICE = {
  title: 'Year 7 Mock Test',
  opensAt: '2027-01-01T05:00:00Z', // Fri 1 Jan, 4:00 pm Melbourne
  closesAt: '2027-01-04T12:59:00Z', // Mon 4 Jan, 11:59 pm Melbourne
  stream: 'selective-entry',
};
const YEAR_3 = { ...NOTICE, title: 'NAPLAN Year 3', closesAt: null, stream: 'naplan' };
const YEAR_5 = { ...YEAR_3, title: 'NAPLAN Year 5' };

const BEFORE = new Date('2026-12-30T00:00:00Z');
const DURING = new Date('2027-01-02T00:00:00Z');

describe('describeMockNotices', () => {
  it('says nothing when there is nothing to announce', () => {
    expect(describeMockNotices([], DURING)).toBeNull();
  });

  it('says the test is open and when it closes once it has opened', () => {
    expect(describeMockNotices([NOTICE], DURING)).toEqual({
      heading: 'Mock test open now',
      detail: 'Year 7 Mock Test · Closes Monday 4 Jan, 11:59 pm',
      fee: '$5',
      countdown: { to: 'closes', until: NOTICE.closesAt },
    });
  });

  it('says when it opens before it has opened', () => {
    expect(describeMockNotices([NOTICE], BEFORE)).toEqual({
      heading: 'Mock test opens Friday 1 Jan, 4:00 pm',
      detail: 'Year 7 Mock Test',
      fee: '$5',
      countdown: { to: 'opens', until: NOTICE.opensAt },
    });
  });

  it('names every open test of the type, with its fee and no closing date', () => {
    const openedLater = { ...YEAR_5, opensAt: '2027-01-01T06:00:00Z' };
    expect(describeMockNotices([YEAR_3, openedLater], DURING)).toEqual({
      heading: 'Mock tests open now',
      detail: 'NAPLAN Year 3 · NAPLAN Year 5',
      fee: '$2',
      countdown: null,
    });
  });

  it('names tests opening together, and leaves out one opening at another time', () => {
    const later = { ...YEAR_5, title: 'NAPLAN Year 7', opensAt: '2027-01-02T05:00:00Z' };
    expect(describeMockNotices([YEAR_3, YEAR_5, later], BEFORE)).toMatchObject({
      heading: 'Mock tests open Friday 1 Jan, 4:00 pm',
      detail: 'NAPLAN Year 3 · NAPLAN Year 5',
    });
  });

  it('never mixes types, whose fees differ', () => {
    expect(describeMockNotices([NOTICE, YEAR_3], DURING)).toMatchObject({
      detail: 'Year 7 Mock Test · Closes Monday 4 Jan, 11:59 pm',
      fee: '$5',
    });
  });
});
