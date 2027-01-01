// The marks one person got in each component of a mock test, for admins.

import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';

import {
  MOCK_ADMIN_RESULTS,
  MOCK_EXAM_RESULT,
  MOCK_MARKING,
  MOCK_RESULT_DASH,
  MOCK_TAKER_ANSWERS,
} from '@/constants';
import { countOutcome } from '@/lib/mock-answers';
import type { MockTakerComponent } from '@/services';

const COUNTED = ['correct', 'partly', 'incorrect', 'blank'] as const;

function marksText({ status, score, total, questions }: MockTakerComponent): string {
  if (status === 'not_started') return MOCK_EXAM_RESULT.notAttempted;
  if (score === null || total === null) return MOCK_ADMIN_RESULTS.inProgress;
  if (countOutcome(questions, 'unmarked') > 0) return MOCK_MARKING.beingMarkedCell;
  return MOCK_TAKER_ANSWERS.marks(score, total);
}

export function MockTakerMarksTable({ components }: { components: MockTakerComponent[] }) {
  // Only written answers can be partly correct, and most tests have none.
  const anyPartly = components.some(({ questions }) => countOutcome(questions, 'partly') > 0);
  const counted = COUNTED.filter((outcome) => outcome !== 'partly' || anyPartly);

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small" aria-label={MOCK_TAKER_ANSWERS.tableLabel}>
        <TableHead>
          <TableRow>
            <TableCell>{MOCK_EXAM_RESULT.component}</TableCell>
            <TableCell align="right">{MOCK_TAKER_ANSWERS.marksColumn}</TableCell>
            {counted.map((outcome) => (
              <TableCell key={outcome} align="right">
                {MOCK_TAKER_ANSWERS.outcomes[outcome]}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {components.map((component) => (
            <TableRow key={component.id}>
              <TableCell component="th" scope="row">
                {component.title}
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>
                {marksText(component)}
              </TableCell>
              {counted.map((outcome) => (
                <TableCell key={outcome} align="right">
                  {component.status === 'submitted'
                    ? countOutcome(component.questions, outcome)
                    : MOCK_RESULT_DASH}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
