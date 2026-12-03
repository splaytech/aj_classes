import { describe, expect, it } from 'vitest';

import { MOCK_TEST_LIMITS } from '@/constants';

import { isMockLocked, mockCodeState, validCodeCount } from './mock-tests';

describe('mock test code rules (docs/delivery/2026-12-03-mock-test-codes)', () => {
  it('names a code unused, used or cancelled', () => {
    expect(mockCodeState({ usedAt: null, cancelledAt: null })).toBe('unused');
    expect(mockCodeState({ usedAt: '2026-12-03T01:00:00Z', cancelledAt: null })).toBe('used');
    expect(mockCodeState({ usedAt: null, cancelledAt: '2026-12-03T01:00:00Z' })).toBe('cancelled');
  });

  it('accepts a whole number of codes in the database range only', () => {
    expect(validCodeCount('1')).toBe(1);
    expect(validCodeCount(' 25 ')).toBe(25);
    expect(validCodeCount(String(MOCK_TEST_LIMITS.codesPerGoMax))).toBe(
      MOCK_TEST_LIMITS.codesPerGoMax,
    );
    for (const text of ['0', '201', '', '2.5', '-3', '1e2', 'ten']) {
      expect(validCodeCount(text)).toBeNull();
    }
  });

  it('calls a test locked only when it needs a code this person has not used', () => {
    expect(isMockLocked({ needsCode: true, unlocked: false })).toBe(true);
    expect(isMockLocked({ needsCode: true, unlocked: true })).toBe(false);
    expect(isMockLocked({ needsCode: false, unlocked: true })).toBe(false);
  });
});
