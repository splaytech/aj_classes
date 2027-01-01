// One component of one person's submitted mock test, question by question: what they chose, what
// was right and the marks. For admins giving feedback; takers and parents never see it.

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import {
  MOCK_FIGURE,
  MOCK_MARKING,
  MOCK_QUESTION_LIST,
  MOCK_TAKER_ANSWERS,
  MOCK_WRITTEN_ANSWER,
} from '@/constants';
import { answerOutcome } from '@/lib/mock-answers';
import { optionLetter } from '@/lib/questions';
import type { MockTakerQuestion } from '@/services';

import { MockFigure } from './MockFigure';
import { MockPassageText } from './MockPassageText';
import { MockPrompt } from './MockPrompt';

const OUTCOME_COLOURS = {
  correct: 'success',
  partly: 'warning',
  incorrect: 'error',
  blank: 'default',
  unmarked: 'info',
} as const;

export function MockTakerAnswers({ questions }: { questions: MockTakerQuestion[] }) {
  return (
    <Stack spacing={2}>
      {questions.map((question, index) => (
        <Stack key={question.id} spacing={2}>
          {question.passage && question.passage.id !== questions[index - 1]?.passage?.id && (
            <PassageFold passage={question.passage} />
          )}
          <AnswerCard question={question} />
        </Stack>
      ))}
    </Stack>
  );
}

function PassageFold({ passage }: { passage: NonNullable<MockTakerQuestion['passage']> }) {
  return (
    <details>
      <summary>{MOCK_MARKING.passage(passage.title)}</summary>
      <MockPassageText passage={passage} first={passage.first} last={passage.last} />
    </details>
  );
}

function AnswerCard({ question }: { question: MockTakerQuestion }) {
  const outcome = answerOutcome(question);
  const headingId = `answer-${question.id}`;
  return (
    <Paper variant="outlined" component="section" aria-labelledby={headingId} sx={{ p: 3 }}>
      <Stack spacing={2}>
        <Stack
          direction="row"
          sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 1, alignItems: 'center' }}
        >
          <Typography id={headingId} component="h3" sx={{ fontWeight: 700 }}>
            {MOCK_QUESTION_LIST.number(question.number)}
          </Typography>
          <Chip
            size="small"
            variant="outlined"
            color={OUTCOME_COLOURS[outcome]}
            label={MOCK_TAKER_ANSWERS.outcomes[outcome]}
          />
          {question.marksEarned !== null && (
            <Typography variant="body2" color="textSecondary">
              {MOCK_WRITTEN_ANSWER.marks(question.marksEarned, question.marks)}
            </Typography>
          )}
        </Stack>

        <MockPrompt text={question.prompt} />
        {question.figure && (
          <MockFigure url={question.figure.url} alt={MOCK_FIGURE.alt(question.number)} />
        )}

        {question.options.length > 0 && <Options question={question} />}
        {question.answerText !== null && (
          <Labelled label={MOCK_TAKER_ANSWERS.writtenAnswer} text={question.answerText} />
        )}
        {question.comment && (
          <Labelled label={MOCK_WRITTEN_ANSWER.comment} text={question.comment} />
        )}
        {question.explanation && (
          <Typography
            variant="body2"
            color="textSecondary"
            sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}
          >
            {MOCK_QUESTION_LIST.explanation(question.explanation)}
          </Typography>
        )}
      </Stack>
    </Paper>
  );
}

function Options({ question }: { question: MockTakerQuestion }) {
  return (
    <Stack component="ol" spacing={1} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {question.options.map((option, index) => {
        const chosen = index === question.selectedOption;
        const correct = index === question.correctOption;
        return (
          <Box
            component="li"
            key={optionLetter(index)}
            sx={{ display: 'flex', gap: 1, fontWeight: chosen || correct ? 700 : 400 }}
          >
            <Box component="span" sx={{ width: 24, flexShrink: 0 }}>
              {optionLetter(index)}
            </Box>
            <Stack
              direction="row"
              sx={{
                flexWrap: 'wrap',
                columnGap: 1,
                rowGap: 0.5,
                alignItems: 'center',
                minWidth: 0,
              }}
            >
              <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                {option}
              </Box>
              {chosen && (
                <Chip
                  size="small"
                  color={correct ? 'success' : 'error'}
                  label={MOCK_TAKER_ANSWERS.chosen}
                />
              )}
              {correct && (
                <Chip
                  size="small"
                  variant="outlined"
                  color="success"
                  label={MOCK_QUESTION_LIST.correct}
                />
              )}
            </Stack>
          </Box>
        );
      })}
    </Stack>
  );
}

function Labelled({ label, text }: { label: string; text: string }) {
  return (
    <Box>
      <Typography sx={{ fontWeight: 700 }}>{label}</Typography>
      <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{text}</Typography>
    </Box>
  );
}
