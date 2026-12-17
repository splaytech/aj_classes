// One question as the printed paper shows it: a number rail (gold when there is a diagram), the
// prompt, the figure, and the options as lettered tiles in two columns.

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Paper from '@mui/material/Paper';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Typography from '@mui/material/Typography';
import CheckIcon from '@mui/icons-material/Check';
import FlagIcon from '@mui/icons-material/Flag';
import OutlinedFlagIcon from '@mui/icons-material/OutlinedFlag';
import { useId } from 'react';
import type { Ref } from 'react';

import { MOCK_FIGURE, MOCK_PAPER, MOCK_TAKE_PAGE } from '@/constants';
import { optionLetter } from '@/lib/questions';
import type { SaveState } from '@/lib/use-answer-autosave';
import type { MockTakeQuestion } from '@/services';

import { MockFigure } from './MockFigure';
import { MockPrompt } from './MockPrompt';
import { MockWrittenAnswer } from './MockWrittenAnswer';
import { SIDE_BY_SIDE } from './passage-layout';
import { tourRing } from './tour-ring';

type MockQuestionCardProps = {
  headingRef?: Ref<HTMLHeadingElement>;
  number: number;
  total: number;
  question: MockTakeQuestion;
  selected: number | null;
  saveState: SaveState | undefined;
  disabled: boolean;
  /** Next to a reading text on a laptop, where the column is narrow. */
  besideText?: boolean;
  marked: boolean;
  onToggleMark: () => void;
  /** The guided tour rings the review button. */
  ringMark?: boolean;
  onOption: (option: number) => void;
  /** A written question's answer, as typed. */
  text?: string;
  onText?: (text: string) => void;
  onTextBlur?: () => void;
};

export function MockQuestionCard({
  headingRef,
  number,
  total,
  question,
  selected,
  saveState,
  disabled,
  besideText = false,
  marked,
  onToggleMark,
  ringMark = false,
  onOption,
  text = '',
  onText,
  onTextBlur,
}: MockQuestionCardProps) {
  const headingId = useId();
  const promptId = useId();
  const hasFigure = Boolean(question.figure);

  return (
    <Paper
      variant="outlined"
      component="section"
      aria-labelledby={headingId}
      sx={{
        display: 'flex',
        overflow: 'hidden',
        borderRadius: 3,
        ...(marked && { border: '3px solid var(--color-review)' }),
      }}
    >
      <Box
        sx={{
          width: { xs: 40, sm: 52 },
          flexShrink: 0,
          pt: 2,
          textAlign: 'center',
          bgcolor: hasFigure ? 'var(--color-secondary)' : 'var(--color-bg-inverse)',
          color: hasFigure ? 'var(--color-text-emphasis)' : 'var(--color-text-inverse)',
        }}
      >
        <Typography
          id={headingId}
          ref={headingRef}
          component="h2"
          tabIndex={-1}
          aria-label={MOCK_TAKE_PAGE.questionOf(number, total)}
          sx={{ m: 0, color: 'inherit', fontWeight: 700, fontSize: '1.125rem' }}
        >
          {number}
        </Typography>
      </Box>

      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          p: { xs: 1.5, sm: 3 },
          display: 'grid',
          gap: 2,
          fontSize: '1.25rem',
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', ...tourRing(ringMark) }}>
          <Button
            size="small"
            variant={marked ? 'contained' : 'outlined'}
            aria-pressed={marked}
            startIcon={marked ? <FlagIcon /> : <OutlinedFlagIcon />}
            onClick={onToggleMark}
            sx={
              marked
                ? {
                    bgcolor: 'var(--color-review)',
                    color: 'var(--color-text-emphasis)',
                    '&:hover': { bgcolor: 'var(--color-review)' },
                  }
                : undefined
            }
          >
            {marked ? MOCK_PAPER.marked : MOCK_PAPER.mark}
          </Button>
        </Box>
        <MockPrompt id={promptId} text={question.prompt} />
        {question.figure && (
          <Box sx={{ display: 'flex', '& img': { maxHeight: { sm: '36vh' } } }}>
            <MockFigure url={question.figure.url} alt={MOCK_FIGURE.alt(number)} />
          </Box>
        )}
        {question.kind === 'written' ? (
          <MockWrittenAnswer
            labelledBy={promptId}
            value={text}
            wordLimit={question.wordLimit ?? null}
            disabled={disabled}
            onChange={(value) => onText?.(value)}
            onBlur={onTextBlur}
          />
        ) : (
          <RadioGroup
            aria-labelledby={promptId}
            value={selected === null ? '' : String(selected)}
            onChange={(event) => onOption(Number(event.target.value))}
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 1,
              ...(besideText && { [SIDE_BY_SIDE]: { gridTemplateColumns: '1fr' } }),
            }}
          >
            {question.options.map((option, optionIndex) => {
              const chosen = selected === optionIndex;
              return (
                <FormControlLabel
                  key={optionLetter(optionIndex)}
                  value={String(optionIndex)}
                  disabled={disabled}
                  control={<Radio size="small" />}
                  label={
                    <Box component="span" sx={{ display: 'flex', gap: 1, minWidth: 0 }}>
                      <Typography component="span" sx={{ fontWeight: 700, color: 'primary.main' }}>
                        {optionLetter(optionIndex)}
                      </Typography>
                      <Typography component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                        {option}
                      </Typography>
                    </Box>
                  }
                  sx={{
                    m: 0,
                    px: 1,
                    minHeight: 60,
                    border: 2,
                    borderRadius: 2,
                    borderColor: chosen ? 'primary.main' : 'transparent',
                    bgcolor: chosen ? 'action.selected' : 'var(--color-bg-subtle)',
                  }}
                />
              );
            })}
          </RadioGroup>
        )}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
          <Typography variant="caption" color="textSecondary">
            {MOCK_TAKE_PAGE.marks(question.marks)}
          </Typography>
          <SaveStatus state={saveState} />
        </Box>
      </Box>
    </Paper>
  );
}

/** "Saving…" while a save is on its way, then "Saved" (announced politely to screen readers). */
function SaveStatus({ state }: { state: SaveState | undefined }) {
  if (!state) return null;
  if (state === 'error') {
    return (
      <Typography variant="caption" color="error" role="status">
        {MOCK_TAKE_PAGE.notSaved}
      </Typography>
    );
  }
  return (
    <Typography
      variant="caption"
      color="textSecondary"
      role="status"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
    >
      {state === 'saved' && <CheckIcon fontSize="inherit" />}
      {state === 'saving' ? MOCK_TAKE_PAGE.saving : MOCK_TAKE_PAGE.saved}
    </Typography>
  );
}
