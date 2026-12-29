// Where one person stands: final score, rank and percentile, then each component's score when the
// admin lets takers see them. Shared by the taker's page and the parent's.

import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';

import { MOCK_COMPONENTS, MOCK_EXAM_RESULT, MOCK_RESULT_DASH } from '@/constants';
import type { MockExamStanding } from '@/services';

import { MockStatCards } from './MockStatCards';
import { SectionCard } from './Panels';

type MockStandingProps = { standing: MockExamStanding; scoreHeading: string };

export function MockStanding({ standing, scoreHeading }: MockStandingProps) {
  const { percentile } = standing;
  return (
    <Stack spacing={3}>
      <MockStatCards
        stats={[
          {
            label: MOCK_EXAM_RESULT.finalScore,
            value: MOCK_EXAM_RESULT.percent(standing.finalScore),
          },
          ...(standing.ranked
            ? [
                { label: MOCK_EXAM_RESULT.rank, value: String(standing.rank) },
                {
                  label: MOCK_EXAM_RESULT.percentile,
                  value: percentile === null ? MOCK_RESULT_DASH : String(percentile),
                  hint: percentile === null ? MOCK_EXAM_RESULT.percentileHint : undefined,
                },
              ]
            : []),
        ]}
      />
      {standing.showComponentScores && (
        <ComponentScores standing={standing} scoreHeading={scoreHeading} />
      )}
    </Stack>
  );
}

function ComponentScores({ standing, scoreHeading }: MockStandingProps) {
  return (
    <SectionCard title={MOCK_EXAM_RESULT.componentsHeading}>
      <TableContainer>
        <Table size="small" aria-label={MOCK_EXAM_RESULT.componentsHeading}>
          <TableHead>
            <TableRow>
              <TableCell>{MOCK_EXAM_RESULT.component}</TableCell>
              <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, width: '30%' }} />
              <TableCell align="right">{scoreHeading}</TableCell>
              <TableCell align="right">{MOCK_EXAM_RESULT.weighting}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {standing.components.map((component) => (
              <TableRow key={component.id}>
                <TableCell sx={{ overflowWrap: 'anywhere' }}>{component.title}</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                  <LinearProgress
                    variant="determinate"
                    value={component.score ?? 0}
                    aria-label={MOCK_EXAM_RESULT.barFor(component.title)}
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </TableCell>
                <TableCell align="right">
                  {typeof component.score === 'number'
                    ? MOCK_EXAM_RESULT.percent(component.score)
                    : MOCK_EXAM_RESULT.notAttempted}
                </TableCell>
                <TableCell align="right">
                  {MOCK_COMPONENTS.percent(component.weight ?? 0)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </SectionCard>
  );
}
