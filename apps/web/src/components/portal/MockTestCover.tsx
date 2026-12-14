// The cover of a mock test, laid out like the printed paper: navy title banner, the key figures,
// then "Before you begin".

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

import { MOCK_PAPER, MOCK_TAKE_PAGE } from '@/constants';
import type { MockCover, MockTestView } from '@/services';

import { MockPrompt } from './MockPrompt';

type MockTestCoverProps = {
  test: MockTestView;
  cover: MockCover | null;
  /** Start (or the code form) and the tour, shown above the instructions. */
  children?: ReactNode;
};

export function MockTestCover({ test, cover, children }: MockTestCoverProps) {
  const tiles = [
    { label: MOCK_PAPER.questionsTile, value: test.questionCount },
    { label: MOCK_PAPER.minutesTile, value: cover?.timeLimitMinutes },
    { label: MOCK_PAPER.optionsTile, value: cover?.optionCount },
    { label: MOCK_PAPER.diagramTile, value: cover?.figureQuestions },
    { label: MOCK_PAPER.textTile, value: cover?.textCount },
  ].filter((tile) => Boolean(tile.value));

  return (
    <Stack spacing={3}>
      <Box
        sx={{
          bgcolor: 'var(--color-bg-inverse)',
          color: 'var(--color-text-inverse)',
          borderLeft: '16px solid var(--color-secondary)',
          borderRadius: 4,
          p: { xs: 3, sm: 5 },
          overflowWrap: 'anywhere',
        }}
      >
        <Typography variant="body2">{MOCK_PAPER.brand}</Typography>
        <Typography
          component="h1"
          sx={{ color: 'inherit', fontSize: { xs: '1.75rem', sm: '2.5rem' }, fontWeight: 700 }}
        >
          {test.title}
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
          gap: 1.5,
        }}
      >
        {tiles.map((tile) => (
          <Box
            key={tile.label}
            sx={{ bgcolor: 'var(--color-bg-subtle)', borderRadius: 3, p: 2, textAlign: 'center' }}
          >
            <Typography sx={{ color: 'primary.main', fontSize: '1.75rem', fontWeight: 700 }}>
              {tile.value}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              {tile.label}
            </Typography>
          </Box>
        ))}
      </Box>

      {children}

      <Paper variant="outlined" component="section" sx={{ p: { xs: 3, sm: 4 }, borderRadius: 3 }}>
        <Stack spacing={2}>
          <Typography
            component="h2"
            sx={{ fontWeight: 700, borderBottom: '3px solid var(--color-secondary)', pb: 1 }}
          >
            {MOCK_PAPER.beforeHeading}
          </Typography>
          <MockPrompt text={test.instructions || MOCK_TAKE_PAGE.noInstructions} />
          <Typography color="textSecondary">
            {MOCK_TAKE_PAGE.questions(test.questionCount)}
          </Typography>
          <Typography color="textSecondary">
            {MOCK_TAKE_PAGE.totalMarks(test.totalMarks)}
          </Typography>
          {test.passMark !== null && (
            <Typography color="textSecondary">{MOCK_TAKE_PAGE.passMark(test.passMark)}</Typography>
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
