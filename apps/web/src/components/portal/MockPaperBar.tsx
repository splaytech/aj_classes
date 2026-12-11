// The bar that stays on screen during a mock test: time left, answered count, the question grid
// button and Submit. The guided tour shows the same bar, ringing one part at a time.

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

import { MOCK_PAPER, MOCK_TAKE_PAGE } from '@/constants';
import type { MockTourSpot } from '@/constants';
import { clockText } from '@/lib/mock-tests';

import { tourRing } from './tour-ring';

type MockPaperBarProps = {
  /** Null when the test has no time limit. */
  timeLeft: number | null;
  answered: number;
  total: number;
  gridOpen: boolean;
  onToggleGrid: () => void;
  submitting: boolean;
  onSubmit: () => void;
  spot?: MockTourSpot;
  /** The question grid, when open. */
  children?: ReactNode;
};

export function MockPaperBar({
  timeLeft,
  answered,
  total,
  gridOpen,
  onToggleGrid,
  submitting,
  onSubmit,
  spot,
  children,
}: MockPaperBarProps) {
  return (
    <Paper
      variant="outlined"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 2,
        p: 1.5,
        borderRadius: 3,
        borderBottom: '3px solid var(--color-secondary)',
      }}
    >
      <Stack
        direction="row"
        sx={{ flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
      >
        {timeLeft !== null && (
          <Typography
            role="timer"
            sx={{
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              color: timeLeft <= 300 ? 'error.main' : 'text.primary',
              ...tourRing(spot === 'timer'),
            }}
          >
            {timeLeft === 0 ? MOCK_PAPER.timeUp : MOCK_PAPER.timeLeft(clockText(timeLeft))}
          </Typography>
        )}
        <Typography
          variant="body2"
          sx={{ fontWeight: 700, ...tourRing(spot === 'answered') }}
          role="status"
        >
          {MOCK_TAKE_PAGE.answered(answered, total)}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Box sx={tourRing(spot === 'grid')}>
            <Button variant="outlined" aria-expanded={gridOpen} onClick={onToggleGrid}>
              {gridOpen ? MOCK_PAPER.hideGrid : MOCK_PAPER.showGrid}
            </Button>
          </Box>
          <Box sx={tourRing(spot === 'submit')}>
            <Button variant="contained" disabled={submitting} onClick={onSubmit}>
              {submitting ? MOCK_TAKE_PAGE.submitting : MOCK_TAKE_PAGE.submit}
            </Button>
          </Box>
        </Stack>
      </Stack>
      {children}
    </Paper>
  );
}
