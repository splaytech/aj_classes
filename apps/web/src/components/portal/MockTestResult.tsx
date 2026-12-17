// The result of a submitted mock test: marks earned out of marks available, and where the taker
// stands. Nothing else: once a test is submitted the database sends no question, choice, answer or
// explanation (migration 20261222100000). Only shown for `submitted`.

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useRef } from 'react';

import { MOCK_RESULT } from '@/constants';
import { mockScoreText } from '@/lib/mock-tests';
import type { MockTestView } from '@/services';

import { SectionCard } from './Panels';
import { MockPassChip } from './MockTestStatusChips';

type MockTestResultProps = {
  test: MockTestView;
  /** Move focus to the result heading when it appears (right after Submit). */
  focusOnShow?: boolean;
};

export function MockTestResult({ test, focusOnShow = false }: MockTestResultProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusOnShow) headingRef.current?.focus();
  }, [focusOnShow]);

  return (
    <Stack spacing={4}>
      <SectionCard title={MOCK_RESULT.heading} headingRef={headingRef}>
        {test.score !== null && test.total !== null && test.percentage !== null && (
          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: 'center', flexWrap: 'wrap' }}
            useFlexGap
          >
            <Typography variant="h5" component="p" sx={{ fontWeight: 700 }}>
              {mockScoreText(test.score, test.total, test.percentage)}
            </Typography>
            <MockPassChip passed={test.passed} />
          </Stack>
        )}
        <Standing test={test} />
      </SectionCard>
    </Stack>
  );
}

/**
 * The line comparing the taker with others. Nothing at 0%, and nothing on a closed test that never
 * got enough takers.
 */
function Standing({ test }: { test: MockTestView }) {
  // Answers are held only while a closing date is still ahead.
  const closed = test.closesAt !== null && !test.answersHeld;
  const { percentile } = test;

  if (percentile === null) {
    return closed ? null : (
      <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
        {MOCK_RESULT.percentilePending}
      </Typography>
    );
  }
  if (percentile === 0) return null;
  return (
    <Typography sx={{ mt: 1 }}>
      {closed ? MOCK_RESULT.percentile(percentile) : MOCK_RESULT.percentileSoFar(percentile)}
    </Typography>
  );
}
