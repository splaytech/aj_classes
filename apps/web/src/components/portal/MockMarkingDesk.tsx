// One written answer at a time: the question, the marking notes, the answer, then marks and a
// comment. Who wrote it is never shown.

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import { MOCK_FIGURE, MOCK_MARKING, MOCK_WRITTEN_LIMITS } from '@/constants';
import { wholeNumberFromText } from '@/lib/mock-tests';
import { usePortalAction } from '@/lib/use-portal-action';
import { countWords } from '@/lib/words';
import { saveMockMark } from '@/services';
import type { MockMarkingAnswer, MockMarkingQuestion, MockMarkingSheet } from '@/services';

import { MockFigure } from './MockFigure';
import { MockPassageText } from './MockPassageText';
import { MockPrompt } from './MockPrompt';

/** The next unmarked answer after this one, going round; this one if none is left. */
function nextUnmarked(answers: MockMarkingAnswer[], from: number): number {
  const after = answers.map((_, step) => (from + step + 1) % answers.length);
  return after.find((index) => answers[index]?.awardedMarks === null) ?? from;
}

export function MockMarkingDesk({ sheet }: { sheet: MockMarkingSheet }) {
  const [answers, setAnswers] = useState(sheet.answers);
  const [at, setAt] = useState(() =>
    Math.max(
      0,
      sheet.answers.findIndex((item) => item.awardedMarks === null),
    ),
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const answer = answers[at];
  const question = sheet.questions.find((item) => item.id === answer?.questionId);
  const left = answers.filter((item) => item.awardedMarks === null).length;
  const overdue = sheet.resultsAt !== null && new Date(sheet.resultsAt) <= new Date();

  function go(index: number) {
    setSavedNotice(false);
    setAt(index);
  }

  function saved(changed: MockMarkingAnswer) {
    const next = answers.map((item, index) => (index === at ? changed : item));
    setAnswers(next);
    setAt(nextUnmarked(next, at));
    setSavedNotice(true);
  }

  if (!answer || !question) {
    return <Typography color="textSecondary">{MOCK_MARKING.noAnswers}</Typography>;
  }

  return (
    <Stack spacing={3}>
      {sheet.published ? (
        <Alert severity="info">{MOCK_MARKING.published}</Alert>
      ) : (
        overdue && left > 0 && <Alert severity="warning">{MOCK_MARKING.lastOnes}</Alert>
      )}
      <Box role="status">
        <Typography sx={{ fontWeight: 700 }}>
          {MOCK_MARKING.position(at + 1, answers.length)}
          {MOCK_MARKING.separator}
          {MOCK_MARKING.left(left)}
        </Typography>
        {savedNotice && <Typography variant="body2">{MOCK_MARKING.saved}</Typography>}
      </Box>

      <QuestionPanel question={question} />

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={1}>
          <Typography component="h2" sx={{ fontWeight: 700 }}>
            {MOCK_MARKING.answerHeading}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {MOCK_MARKING.wordCount(countWords(answer.text), question.wordLimit)}
          </Typography>
          <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {answer.text}
          </Typography>
        </Stack>
      </Paper>

      <MarkForm
        key={`${answer.attemptId}:${answer.questionId}`}
        answer={answer}
        outOf={question.marks}
        locked={sheet.published}
        onSaved={saved}
      />

      <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between' }}>
        <Button variant="outlined" disabled={at === 0} onClick={() => go(at - 1)}>
          {MOCK_MARKING.previous}
        </Button>
        <Button variant="outlined" disabled={at === answers.length - 1} onClick={() => go(at + 1)}>
          {MOCK_MARKING.next}
        </Button>
      </Stack>
    </Stack>
  );
}

function QuestionPanel({ question }: { question: MockMarkingQuestion }) {
  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Stack spacing={2}>
        <Typography component="h2" sx={{ fontWeight: 700 }}>
          {MOCK_MARKING.question(question.number)}
        </Typography>
        {question.passage && (
          <details>
            <summary>{MOCK_MARKING.passage(question.passage.title)}</summary>
            <MockPassageText
              passage={question.passage}
              first={question.number}
              last={question.number}
            />
          </details>
        )}
        <MockPrompt text={question.prompt} />
        {question.figure && (
          <MockFigure url={question.figure.url} alt={MOCK_FIGURE.alt(question.number)} />
        )}
        {question.markingNotes && (
          <Alert severity="info" icon={false}>
            <Typography sx={{ fontWeight: 700 }}>{MOCK_MARKING.notesHeading}</Typography>
            <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
              {question.markingNotes}
            </Typography>
          </Alert>
        )}
      </Stack>
    </Paper>
  );
}

type MarkFormProps = {
  answer: MockMarkingAnswer;
  outOf: number;
  locked: boolean;
  onSaved: (answer: MockMarkingAnswer) => void;
};

function MarkForm({ answer, outOf, locked, onSaved }: MarkFormProps) {
  const [marksText, setMarksText] = useState(String(answer.awardedMarks ?? ''));
  const [comment, setComment] = useState(answer.comment);
  const [error, setError] = useState('');
  const action = usePortalAction();

  async function save() {
    const marks = wholeNumberFromText(marksText);
    if (!Number.isInteger(marks) || marks > outOf) {
      setError(MOCK_MARKING.marksRange(outOf));
      return;
    }
    setError('');
    let markedAt = answer.markedAt;
    const worked = await action.run(async () => {
      const result = await saveMockMark({
        attemptId: answer.attemptId,
        questionId: answer.questionId,
        marks,
        comment,
        seenMarkedAt: answer.markedAt,
      });
      if (result.ok) markedAt = result.data;
      return result;
    });
    if (worked) onSaved({ ...answer, awardedMarks: marks, comment: comment.trim(), markedAt });
  }

  return (
    <Stack
      component="form"
      spacing={2}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      {action.error && <Alert severity="error">{action.error}</Alert>}
      <TextField
        label={MOCK_MARKING.marksLabel(outOf)}
        type="number"
        value={marksText}
        disabled={locked}
        onChange={(event) => setMarksText(event.target.value)}
        error={Boolean(error)}
        helperText={error}
        slotProps={{ htmlInput: { min: 0, max: outOf, step: 1 } }}
        sx={{ maxWidth: 240 }}
      />
      <TextField
        label={MOCK_MARKING.commentLabel}
        value={comment}
        disabled={locked}
        onChange={(event) => setComment(event.target.value)}
        slotProps={{ htmlInput: { maxLength: MOCK_WRITTEN_LIMITS.commentMax } }}
        multiline
        minRows={2}
      />
      <Box>
        <Button type="submit" variant="contained" disabled={locked || action.busy}>
          {action.busy ? MOCK_MARKING.saving : MOCK_MARKING.save}
        </Button>
      </Box>
    </Stack>
  );
}
