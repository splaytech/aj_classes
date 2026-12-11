// Every question of a mock test at a glance: answered (navy), not answered (outlined) and marked
// for review (amber). Choosing a number goes to that question.

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { MOCK_PAPER } from '@/constants';

export type IndexEntry = { id: string; answered: boolean; marked: boolean };

type MockQuestionIndexProps = { entries: IndexEntry[]; onJump: (index: number) => void };

const SWATCH = {
  answered: { bgcolor: 'var(--color-bg-inverse)', color: 'var(--color-text-inverse)' },
  pending: { bgcolor: 'var(--color-surface)', color: 'var(--color-text-emphasis)' },
  review: { bgcolor: 'var(--color-review)', color: 'var(--color-text-emphasis)' },
} as const;

function swatchOf({ answered, marked }: IndexEntry) {
  if (marked) return SWATCH.review;
  return answered ? SWATCH.answered : SWATCH.pending;
}

export function MockQuestionIndex({ entries, onJump }: MockQuestionIndexProps) {
  const answered = entries.filter((entry) => entry.answered).length;
  const legend = [
    { text: MOCK_PAPER.legendAnswered(answered), swatch: SWATCH.answered },
    { text: MOCK_PAPER.legendPending(entries.length - answered), swatch: SWATCH.pending },
    {
      text: MOCK_PAPER.legendReview(entries.filter((entry) => entry.marked).length),
      swatch: SWATCH.review,
    },
  ];

  return (
    <Box component="nav" aria-label={MOCK_PAPER.gridLabel} sx={{ display: 'grid', gap: 1.5 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        {legend.map(({ text, swatch }) => (
          <Box key={text} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box
              aria-hidden
              sx={{
                width: 16,
                height: 16,
                borderRadius: 1,
                border: 1,
                borderColor: 'divider',
                ...swatch,
              }}
            />
            <Typography variant="body2">{text}</Typography>
          </Box>
        ))}
      </Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))',
          gap: 0.75,
          maxHeight: '40vh',
          overflowY: 'auto',
        }}
      >
        {entries.map((entry, index) => (
          <Button
            key={entry.id}
            variant="outlined"
            aria-label={MOCK_PAPER.jump(index + 1, entry.answered, entry.marked)}
            onClick={() => onJump(index)}
            sx={{ minWidth: 0, px: 0, ...swatchOf(entry), '&:hover': swatchOf(entry) }}
          >
            {index + 1}
            {/* An amber tile that is already answered keeps a tick, so the two aren't confused. */}
            {entry.marked && entry.answered ? ' ✓' : ''}
          </Button>
        ))}
      </Box>
    </Box>
  );
}
