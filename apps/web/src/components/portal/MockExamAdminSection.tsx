// The "Mock tests with components" part of the admin mock test list.

import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';

import { MOCK_EXAMS_ADMIN, MOCK_EXAM_TIME, adminMockExamPath } from '@/constants';
import { formatMelbourne } from '@/lib/melbourne-time';
import { mockClosingState } from '@/lib/mock-tests';
import type { MockExamSummary } from '@/services';

import { MockExamDialog } from './MockExamDialogs';
import { MockClosedChip, MockTestStatusChip } from './MockTestStatusChips';

function WindowText({ exam, isClosed }: { exam: MockExamSummary; isClosed: boolean }) {
  if (!exam.opensAt || !(exam.closesAt || exam.neverCloses)) return MOCK_EXAMS_ADMIN.notSet;
  return (
    <>
      {MOCK_EXAM_TIME.opens(formatMelbourne(exam.opensAt))}
      <br />
      {exam.closesAt
        ? (isClosed ? MOCK_EXAM_TIME.closed : MOCK_EXAM_TIME.closes)(formatMelbourne(exam.closesAt))
        : MOCK_EXAM_TIME.noClosing}
    </>
  );
}

export function MockExamAdminSection({ exams }: { exams: MockExamSummary[] }) {
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const columns = MOCK_EXAMS_ADMIN.columns;
  const now = new Date();
  // A draft was never open, so it is never Closed.
  const isClosed = (exam: MockExamSummary) =>
    exam.status === 'released' && mockClosingState(exam.closesAt, now) === 'closed';

  return (
    <Stack component="section" spacing={2} sx={{ mb: 6 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
      >
        <div>
          <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
            {MOCK_EXAMS_ADMIN.heading}
          </Typography>
          <Typography color="textSecondary">{MOCK_EXAMS_ADMIN.intro}</Typography>
        </div>
        <Button variant="outlined" sx={{ flexShrink: 0 }} onClick={() => setCreating(true)}>
          {MOCK_EXAMS_ADMIN.newButton}
        </Button>
      </Stack>

      {exams.length === 0 ? (
        <Typography color="textSecondary">{MOCK_EXAMS_ADMIN.empty}</Typography>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small" aria-label={MOCK_EXAMS_ADMIN.tableLabel}>
            <TableHead>
              <TableRow>
                <TableCell>{columns.title}</TableCell>
                <TableCell>{columns.status}</TableCell>
                <TableCell>{columns.window}</TableCell>
                <TableCell align="right">{columns.components}</TableCell>
                <TableCell align="right">{columns.questions}</TableCell>
                <TableCell align="right">{columns.takers}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {exams.map((exam) => (
                <TableRow key={exam.id} hover>
                  <TableCell sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                    <Link component={RouterLink} to={adminMockExamPath(exam.id)}>
                      {exam.title}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <MockTestStatusChip status={exam.status} />
                      {isClosed(exam) && <MockClosedChip />}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <WindowText exam={exam} isClosed={isClosed(exam)} />
                  </TableCell>
                  <TableCell align="right">{exam.componentCount}</TableCell>
                  <TableCell align="right">{exam.questionCount}</TableCell>
                  <TableCell align="right">{exam.takerCount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {creating && (
        <MockExamDialog
          existing={null}
          onSaved={(examId) => void navigate(adminMockExamPath(examId))}
          onClose={() => setCreating(false)}
        />
      )}
    </Stack>
  );
}
