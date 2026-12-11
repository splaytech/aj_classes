// The last look before submitting: what is answered, pending and marked for review, with a way
// back to any of them.

import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { useId } from 'react';

import { MOCK_PAPER, MOCK_TAKE_PAGE } from '@/constants';

import { MockQuestionIndex } from './MockQuestionIndex';
import type { IndexEntry } from './MockQuestionIndex';

type MockSubmitDialogProps = {
  open: boolean;
  entries: IndexEntry[];
  busy: boolean;
  onJump: (index: number) => void;
  onConfirm: () => void;
  onClose: () => void;
};

export function MockSubmitDialog({
  open,
  entries,
  busy,
  onJump,
  onConfirm,
  onClose,
}: MockSubmitDialogProps) {
  const titleId = useId();
  const unanswered = entries.filter((entry) => !entry.answered).length;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby={titleId}>
      <DialogTitle id={titleId}>{MOCK_TAKE_PAGE.confirmSubmitTitle}</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2 }}>
        <Typography>{MOCK_TAKE_PAGE.confirmSubmitText(unanswered)}</Typography>
        <Typography variant="body2" color="textSecondary">
          {MOCK_PAPER.reviewHint}
        </Typography>
        <MockQuestionIndex entries={entries} onJump={onJump} />
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button variant="outlined" onClick={onClose}>
          {MOCK_PAPER.keepWorking}
        </Button>
        <Button variant="contained" disabled={busy} onClick={onConfirm}>
          {MOCK_TAKE_PAGE.submit}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
