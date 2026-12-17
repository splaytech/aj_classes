// The box for a typed answer, with a word count against the limit if there is one. Going over is
// warned about, never cut off: the teacher sees the count too.

import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { MOCK_WRITTEN_ANSWER, MOCK_WRITTEN_LIMITS } from '@/constants';
import { countWords } from '@/lib/words';

type MockWrittenAnswerProps = {
  /** The id of the question text, which names the box. */
  labelledBy: string;
  value: string;
  wordLimit: number | null;
  disabled: boolean;
  onChange: (value: string) => void;
  onBlur?: () => void;
};

export function MockWrittenAnswer({
  labelledBy,
  value,
  wordLimit,
  disabled,
  onChange,
  onBlur,
}: MockWrittenAnswerProps) {
  const count = countWords(value);
  const over = wordLimit === null ? 0 : Math.max(0, count - wordLimit);

  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <TextField
        multiline
        minRows={8}
        fullWidth
        value={value}
        disabled={disabled}
        placeholder={MOCK_WRITTEN_ANSWER.label}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        slotProps={{
          htmlInput: {
            'aria-labelledby': labelledBy,
            maxLength: MOCK_WRITTEN_LIMITS.answerMax,
          },
        }}
      />
      <Typography variant="body2" color={over ? 'error' : 'textSecondary'}>
        {wordLimit === null
          ? MOCK_WRITTEN_ANSWER.count(count)
          : MOCK_WRITTEN_ANSWER.countOfLimit(count, wordLimit)}
        {over > 0 && ` · ${MOCK_WRITTEN_ANSWER.over(over)}`}
      </Typography>
    </Box>
  );
}
