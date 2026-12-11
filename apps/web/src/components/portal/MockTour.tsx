// A guided tour of the test screen with one practice question. It uses the real bar and question
// card, saves nothing and runs no clock.

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import { MOCK_TOUR } from '@/constants';

import { MockPaperBar } from './MockPaperBar';
import { MockQuestionCard } from './MockQuestionCard';
import { tourRing } from './tour-ring';

const SAMPLE_SECONDS = 35 * 60;
const noop = () => {};

export function MockTour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [marked, setMarked] = useState(false);
  const current = MOCK_TOUR.steps[step] ?? MOCK_TOUR.steps[0];
  const last = step === MOCK_TOUR.steps.length - 1;

  function start() {
    setStep(0);
    setSelected(null);
    setMarked(false);
    setOpen(true);
  }

  return (
    <Paper
      variant="outlined"
      sx={{ p: 2, borderRadius: 3, borderLeft: '8px solid var(--color-secondary)' }}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
        <Typography sx={{ flex: '1 1 260px' }}>{MOCK_TOUR.invite}</Typography>
        <Button variant="outlined" onClick={start}>
          {MOCK_TOUR.open}
        </Button>
      </Box>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="md"
        aria-labelledby="mock-tour-title"
      >
        <DialogTitle id="mock-tour-title">{MOCK_TOUR.title}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, alignContent: 'start' }}>
          <Box sx={{ pt: 1 }}>
            <MockPaperBar
              timeLeft={SAMPLE_SECONDS}
              answered={selected === null ? 0 : 1}
              total={1}
              gridOpen={false}
              onToggleGrid={noop}
              submitting={false}
              onSubmit={noop}
              spot={current.spot}
            />
          </Box>
          <Box sx={tourRing(current.spot === 'question')}>
            <MockQuestionCard
              number={1}
              total={1}
              question={{
                id: 'sample',
                position: 1,
                prompt: MOCK_TOUR.samplePrompt,
                options: [...MOCK_TOUR.sampleOptions],
                marks: 1,
                selectedOption: null,
              }}
              selected={selected}
              saveState={selected === null ? undefined : 'saved'}
              disabled={false}
              marked={marked}
              onToggleMark={() => setMarked((on) => !on)}
              ringMark={current.spot === 'review'}
              onOption={setSelected}
            />
          </Box>
        </DialogContent>
        <Box
          aria-live="polite"
          sx={{
            bgcolor: 'var(--color-bg-inverse)',
            color: 'var(--color-text-inverse)',
            px: 3,
            py: 2,
          }}
        >
          <Typography variant="body2">
            {MOCK_TOUR.stepOf(step + 1, MOCK_TOUR.steps.length)}
          </Typography>
          <Typography sx={{ fontWeight: 700, fontSize: '1.125rem' }}>{current.title}</Typography>
          <Typography>{current.text}</Typography>
        </Box>
        <DialogActions sx={{ justifyContent: 'space-between', p: 2 }}>
          <Button onClick={() => setOpen(false)}>{MOCK_TOUR.close}</Button>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="outlined" disabled={step === 0} onClick={() => setStep(step - 1)}>
              {MOCK_TOUR.back}
            </Button>
            <Button variant="contained" onClick={() => (last ? setOpen(false) : setStep(step + 1))}>
              {last ? MOCK_TOUR.finish : MOCK_TOUR.next}
            </Button>
          </Box>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
