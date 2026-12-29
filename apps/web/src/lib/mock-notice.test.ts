import { describe, expect, it } from 'vitest';

import { MOCK_NOTICE } from '@/constants';

import { describeMockNotices } from './mock-notice';

const FRIDAY = { opensAt: '2027-01-01T05:00:00Z' }; // Fri 1 Jan, 4:00 pm Melbourne
const SATURDAY = { opensAt: '2027-01-02T05:00:00Z' };

const BEFORE = new Date('2026-12-30T00:00:00Z');
const FRIDAY_NIGHT = new Date('2027-01-01T10:00:00Z');

describe('describeMockNotices', () => {
  it('says nothing when there is nothing to announce', () => {
    expect(describeMockNotices([], BEFORE)).toBeNull();
  });

  it('says mock tests are live as soon as one is open, whatever the order', () => {
    expect(describeMockNotices([SATURDAY, FRIDAY], FRIDAY_NIGHT)).toEqual({
      heading: 'Mock tests are live',
      detail: 'Sign in to view which ones are live and attempt them.',
      opensAt: null,
    });
  });

  it('says when the first one opens before any has opened', () => {
    expect(describeMockNotices([SATURDAY, FRIDAY], BEFORE)).toEqual({
      heading: 'Mock tests open Friday 1 Jan, 4:00 pm',
      detail: MOCK_NOTICE.opensDetail,
      opensAt: FRIDAY.opensAt,
    });
  });
});
