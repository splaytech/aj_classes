// Rank, final score and percentile, with no names. One row is the reader's own (or their child's);
// a row of dots stands for the places left out.

import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { Fragment } from 'react';

import { MOCK_EXAM_RESULT, MOCK_LEADERBOARD, MOCK_RESULT_DASH } from '@/constants';
import type { MockLeaderboard } from '@/services';

type MockLeaderboardTableProps = { rows: MockLeaderboard['rows']; ownLabel: string };

export function MockLeaderboardTable({ rows, ownLabel }: MockLeaderboardTableProps) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small" aria-label={MOCK_LEADERBOARD.tableLabel}>
        <TableHead>
          <TableRow>
            <TableCell>{MOCK_LEADERBOARD.rank}</TableCell>
            <TableCell aria-label={MOCK_LEADERBOARD.who} />
            <TableCell align="right">{MOCK_LEADERBOARD.score}</TableCell>
            <TableCell align="right">{MOCK_LEADERBOARD.percentile}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, index) => (
            <Fragment key={row.position}>
              {index > 0 && row.position > (rows[index - 1]?.position ?? 0) + 1 && (
                <TableRow>
                  <TableCell colSpan={4}>{MOCK_LEADERBOARD.gap}</TableCell>
                </TableRow>
              )}
              <TableRow
                selected={row.highlighted}
                sx={{ '& td': { fontWeight: row.highlighted ? 700 : undefined } }}
              >
                <TableCell>{row.rank}</TableCell>
                <TableCell>{row.highlighted ? ownLabel : ''}</TableCell>
                <TableCell align="right">{MOCK_EXAM_RESULT.percent(row.score)}</TableCell>
                <TableCell align="right">{row.percentile ?? MOCK_RESULT_DASH}</TableCell>
              </TableRow>
            </Fragment>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
