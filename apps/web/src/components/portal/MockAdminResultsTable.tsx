// Every taker of a mock test with components, best first. All rows, scrolling under a fixed
// heading row. A name opens that person's answers.

import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { Link as RouterLink } from 'react-router';

import {
  MOCK_ADMIN_RESULTS,
  MOCK_EXAM_RESULT,
  MOCK_MARKING,
  MOCK_RESULT_DASH,
  adminMockTakerAnswersPath,
} from '@/constants';
import type { MockAdminResults } from '@/services';

type Cell = MockAdminResults['rows'][number]['components'][number];

function cellText(cell: Cell): string {
  if (cell.status === 'not_started') return MOCK_EXAM_RESULT.notAttempted;
  if (cell.status === 'in_progress') return MOCK_ADMIN_RESULTS.inProgress;
  if (cell.unmarked > 0) return MOCK_MARKING.beingMarkedCell;
  return cell.score === null ? MOCK_RESULT_DASH : cell.score.toFixed(1);
}

export function MockAdminResultsTable({ results }: { results: MockAdminResults }) {
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: '70vh' }}>
      <Table size="small" stickyHeader aria-label={MOCK_ADMIN_RESULTS.tableLabel}>
        <TableHead>
          <TableRow>
            <TableCell>{MOCK_ADMIN_RESULTS.rank}</TableCell>
            <TableCell>{MOCK_ADMIN_RESULTS.student}</TableCell>
            {results.components.map((component) => (
              <TableCell key={component.id} align="right">
                {MOCK_ADMIN_RESULTS.componentColumn(component.title, component.median)}
              </TableCell>
            ))}
            <TableCell align="right">{MOCK_ADMIN_RESULTS.final}</TableCell>
            <TableCell align="right">{MOCK_ADMIN_RESULTS.percentile}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {results.rows.map((row) => (
            <TableRow key={row.takerId}>
              <TableCell>{row.rank ?? MOCK_RESULT_DASH}</TableCell>
              <TableCell sx={{ minWidth: 140 }}>
                <Link
                  component={RouterLink}
                  to={adminMockTakerAnswersPath(results.examId, row.takerId)}
                  aria-label={MOCK_ADMIN_RESULTS.answersFor(row.name ?? MOCK_ADMIN_RESULTS.noName)}
                >
                  {row.name ?? MOCK_ADMIN_RESULTS.noName}
                </Link>
              </TableCell>
              {row.components.map((cell) => (
                <TableCell key={cell.id} align="right">
                  {cellText(cell)}
                </TableCell>
              ))}
              <TableCell align="right" sx={{ fontWeight: 700 }}>
                {row.score === null ? MOCK_RESULT_DASH : row.score.toFixed(1)}
              </TableCell>
              <TableCell align="right">{row.percentile ?? MOCK_RESULT_DASH}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
