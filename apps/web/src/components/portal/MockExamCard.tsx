// One mock test with components in a taker's list: how many components, how far they've got, and
// when it is open. Never a score: before results are out it says when they are due, then links to
// them.

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';

import {
  MOCK_EXAM_LIST,
  MOCK_EXAM_RESULT,
  MOCK_EXAM_TIME,
  MOCK_TESTS_LIST,
  mockExamPath,
  mockExamResultPath,
} from '@/constants';
import type { MockTakerArea } from '@/constants';
import { formatMelbourne } from '@/lib/melbourne-time';
import { hasAnyTag, pendingResultsText } from '@/lib/mock-exams';
import { isMockLocked, mockClosingState } from '@/lib/mock-tests';
import type { MockExamListItem } from '@/services';

import { MockTagLine } from './MockTagLine';
import { MockClosedChip, MockLockedChip } from './MockTestStatusChips';

type MockExamCardProps = { exam: MockExamListItem; area: MockTakerArea; now: Date };

/** Null when it is open with no closing date: there is no date to say. */
function windowText({ opensAt, closesAt }: MockExamListItem, now: Date): string | null {
  if (new Date(opensAt) > now) return MOCK_EXAM_TIME.opens(formatMelbourne(opensAt));
  if (!closesAt) return null;
  const say = new Date(closesAt) <= now ? MOCK_EXAM_TIME.closed : MOCK_EXAM_TIME.closes;
  return say(formatMelbourne(closesAt));
}

export function MockExamCard({ exam, area, now }: MockExamCardProps) {
  const closed = mockClosingState(exam.closesAt, now) === 'closed';
  const locked = isMockLocked(exam) && !closed;
  const hasResult = exam.resultsReady && exam.doneCount > 0;
  const window = windowText(exam, now);
  const label = locked
    ? MOCK_TESTS_LIST.enterCode
    : exam.running
      ? MOCK_EXAM_LIST.resume
      : MOCK_EXAM_LIST.open;

  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
      >
        <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          <Typography component="h2" sx={{ fontWeight: 700 }}>
            {exam.title}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {MOCK_EXAM_LIST.componentCount(exam.componentCount, exam.doneCount)}
          </Typography>
          {window && (
            <Typography variant="body2" color="textSecondary">
              {MOCK_EXAM_TIME.inZone(window)}
            </Typography>
          )}
          {!exam.resultsReady && (
            <Typography variant="body2" color="textSecondary">
              {pendingResultsText(exam.resultsAt, now, true)}
            </Typography>
          )}
          {hasAnyTag(exam.tags) && <MockTagLine tags={exam.tags} />}
          <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1, flexWrap: 'wrap' }}>
            {locked && <MockLockedChip />}
            {closed && <MockClosedChip />}
          </Stack>
        </Box>
        <Button
          variant="contained"
          component={RouterLink}
          to={hasResult ? mockExamResultPath(area, exam.id) : mockExamPath(area, exam.id)}
        >
          {hasResult ? MOCK_EXAM_RESULT.view : label}
        </Button>
      </Stack>
    </Paper>
  );
}
