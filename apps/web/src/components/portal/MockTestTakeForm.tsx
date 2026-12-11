// Taking a mock test on its own full screen: one question per page, a top bar with the countdown,
// the answered count and a grid to jump to any question, and Previous and Next at the bottom.
// Autosave as each option is chosen; Submit confirms and counts the blanks, and needs at least one
// answer (L-6, docs/delivery/2026-12-03-mock-test-codes). When the time runs out the saved answers
// are submitted. Nothing here ever holds an answer key: the data has none until after submit.

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Link } from 'react-router';

import { MOCK_PAPER, MOCK_TAKE_PAGE, PORTAL_ERRORS } from '@/constants';
import { unansweredCount } from '@/lib/mock-tests';
import { useAnswerAutosave } from '@/lib/use-answer-autosave';
import { useCountdown } from '@/lib/use-countdown';
import { useReviewMarks } from '@/lib/use-review-marks';
import { usePortalAction } from '@/lib/use-portal-action';
import { saveMockAnswer, submitMockTest } from '@/services';
import type { AnswerChange, MockTakeQuestion, MockTestView, Result } from '@/services';

import { MockPaperBar } from './MockPaperBar';
import { MockQuestionCard } from './MockQuestionCard';
import { MockQuestionIndex } from './MockQuestionIndex';
import { MockSubmitDialog } from './MockSubmitDialog';

// Only a chosen option is ever saved; a written answer does not exist in a mock test.
const NOT_AN_OPTION: Result = { ok: false, error: 'invalidInput' };

type MockTestTakeFormProps = {
  test: MockTestView;
  /** Seconds left when the page loaded; null when the test has no time limit. */
  secondsLeft?: number | null;
  /** Called once the submit worked, so the page can load the result. */
  onSubmitted: () => void;
  /** Move focus to the question when the form appears (right after Start). */
  focusOnShow?: boolean;
  /** Where Exit goes; answers are already saved. */
  exitTo?: string;
};

export function MockTestTakeForm({
  test,
  secondsLeft = null,
  onSubmitted,
  focusOnShow = false,
  exitTo,
}: MockTestTakeFormProps) {
  const [answers, setAnswers] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(test.questions.map((question) => [question.id, question.selectedOption])),
  );
  // What the database holds: the counts use this, so a choice whose save failed stays on screen
  // (AC 28) but counts as unanswered, and the confirmation never says "all answered" over a blank.
  const [saved, setSaved] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(test.questions.map((question) => [question.id, question.selectedOption])),
  );
  const [confirming, setConfirming] = useState(false);
  const [needsAnswer, setNeedsAnswer] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const { marks, toggleMark } = useReviewMarks(test.id);
  const submitAction = usePortalAction();
  const [index, setIndex] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Focus follows a move to another question, so a screen reader hears where it is.
  const focusQuestion = useRef(false);
  const timeLeft = useCountdown(secondsLeft);
  const timeUp = timeLeft === 0;
  const autoSubmitted = useRef(false);

  useEffect(() => {
    if (focusQuestion.current) headingRef.current?.focus();
    focusQuestion.current = false;
  }, [index]);

  const save = useCallback(
    async (questionId: string, change: AnswerChange): Promise<Result> => {
      if (!('option' in change) || change.option === null) return NOT_AN_OPTION;
      const option = change.option;
      const result = await saveMockAnswer(test.id, questionId, option);
      if (result.ok) setSaved((current) => ({ ...current, [questionId]: option }));
      return result;
    },
    [test.id],
  );
  const autosave = useAnswerAutosave(save);

  const total = test.questions.length;
  const unanswered = unansweredCount(test.questions, saved);
  const anySaved = unanswered < total;
  const question = test.questions[index] as MockTakeQuestion;
  const last = index === total - 1;

  // Runs once, when the time is up: the ref stops a second submit.
  useEffect(() => {
    if (!timeUp || !anySaved || autoSubmitted.current) return;
    autoSubmitted.current = true;
    setConfirming(false);
    void submit();
    // Not on every `submit` change: only the time running out may trigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeUp, anySaved]);

  function chooseOption(questionId: string, option: number) {
    setNeedsAnswer(false);
    setAnswers((current) => ({ ...current, [questionId]: option }));
    autosave.saveOption(questionId, option);
  }

  const entries = test.questions.map(({ id }) => ({
    id,
    answered: saved[id] != null,
    marked: marks.has(id),
  }));

  function goTo(newIndex: number) {
    setShowGrid(false);
    setConfirming(false);
    focusQuestion.current = true;
    setIndex(newIndex);
  }

  function askToSubmit() {
    const anyChosen = Object.values(answers).some((option) => option != null);
    setNeedsAnswer(!anyChosen);
    if (anyChosen) setConfirming(true);
  }

  async function submit() {
    setConfirming(false);
    const done = await submitAction.run(async () => {
      await autosave.flushAll();
      return submitMockTest(test.id);
    });
    if (done) onSubmitted();
  }

  return (
    <Dialog
      fullScreen
      open
      aria-label={test.title}
      // After Start the question takes focus; otherwise the dialog itself does.
      slotProps={{
        transition: {
          onEntered: () => {
            if (focusOnShow) headingRef.current?.focus();
          },
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          bgcolor: 'var(--color-bg-subtle)',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            px: 2,
            py: 1,
            bgcolor: 'var(--color-bg-inverse)',
            color: 'var(--color-text-inverse)',
          }}
        >
          <Typography sx={{ fontWeight: 700, minWidth: 0, overflowWrap: 'anywhere' }}>
            {test.title}
          </Typography>
          {exitTo && (
            <Button component={Link} to={exitTo} title={MOCK_PAPER.exitHint} color="inherit">
              {MOCK_PAPER.exit}
            </Button>
          )}
        </Box>
        <Box sx={{ width: '100%', maxWidth: 900, mx: 'auto', px: 1.5, pt: 1.5 }}>
          <MockPaperBar
            timeLeft={timeLeft}
            answered={total - unanswered}
            total={total}
            gridOpen={showGrid}
            onToggleGrid={() => setShowGrid((open) => !open)}
            submitting={submitAction.busy}
            onSubmit={askToSubmit}
          >
            {showGrid && (
              <Box sx={{ mt: 1.5 }}>
                <MockQuestionIndex entries={entries} onJump={goTo} />
              </Box>
            )}
          </MockPaperBar>
          <LinearProgress
            variant="determinate"
            value={total ? ((total - unanswered) / total) * 100 : 0}
            aria-label={MOCK_PAPER.progress}
            sx={{ mt: 1, height: 6, borderRadius: 3 }}
          />
        </Box>

        {/* Keyed by question, so each one opens at its top. */}
        <Box key={question.id} sx={{ flexGrow: 1, overflowY: 'auto', px: 1.5, py: 2 }}>
          <Box sx={{ maxWidth: 876, mx: 'auto', display: 'grid', gap: 2 }}>
            <Box aria-live="polite">
              {timeLeft !== null && MOCK_PAPER.warnings[timeLeft] && (
                <Alert severity="warning">{MOCK_PAPER.warnings[timeLeft]}</Alert>
              )}
            </Box>
            {timeUp && (
              <Alert severity="warning">
                {anySaved ? MOCK_PAPER.timeUpSubmitting : MOCK_PAPER.timeUpNothing}
              </Alert>
            )}
            {autosave.lastError && (
              <Alert severity="error">
                {autosave.lastError === 'network'
                  ? MOCK_TAKE_PAGE.saveFailed
                  : PORTAL_ERRORS[autosave.lastError]}
              </Alert>
            )}
            {needsAnswer && <Alert severity="error">{PORTAL_ERRORS.mockNoAnswers}</Alert>}
            {submitAction.error && <Alert severity="error">{submitAction.error}</Alert>}
            <MockQuestionCard
              headingRef={headingRef}
              number={index + 1}
              total={total}
              question={question}
              selected={answers[question.id] ?? null}
              saveState={autosave.states[question.id]}
              disabled={timeUp}
              marked={marks.has(question.id)}
              onToggleMark={() => toggleMark(question.id)}
              onOption={(option) => chooseOption(question.id, option)}
            />
            {last && (
              <Typography sx={{ textAlign: 'center' }} color="textSecondary">
                {MOCK_PAPER.endOfTest}
              </Typography>
            )}
          </Box>
        </Box>

        <Box
          sx={{
            borderTop: '3px solid var(--color-secondary)',
            bgcolor: 'background.paper',
            p: 1.5,
          }}
        >
          <Box
            sx={{
              maxWidth: 876,
              mx: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
            }}
          >
            <Button
              variant="outlined"
              size="large"
              disabled={index === 0}
              onClick={() => goTo(index - 1)}
            >
              {MOCK_TAKE_PAGE.previous}
            </Button>
            <Typography sx={{ fontWeight: 700 }}>
              {MOCK_TAKE_PAGE.questionOf(index + 1, total)}
            </Typography>
            {last ? (
              <Button
                variant="contained"
                size="large"
                disabled={submitAction.busy}
                onClick={askToSubmit}
              >
                {submitAction.busy ? MOCK_TAKE_PAGE.submitting : MOCK_TAKE_PAGE.submit}
              </Button>
            ) : (
              <Button variant="contained" size="large" onClick={() => goTo(index + 1)}>
                {MOCK_TAKE_PAGE.next}
              </Button>
            )}
          </Box>
        </Box>
      </Box>

      <MockSubmitDialog
        open={confirming}
        entries={entries}
        busy={submitAction.busy}
        onJump={goTo}
        onConfirm={submit}
        onClose={() => setConfirming(false)}
      />
    </Dialog>
  );
}
