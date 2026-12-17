// Taking a mock test on its own full screen: one question per page (a reading text shares its page
// with all its questions), a top bar with the countdown,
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

import {
  MOCK_PAPER,
  MOCK_TAKE_PAGE,
  MOCK_WRITTEN_ANSWER,
  MOCK_WRITTEN_SAVE_MAX_WAIT_MS,
  PORTAL_ERRORS,
} from '@/constants';
import { testPages, unansweredCount } from '@/lib/mock-tests';
import { useAnswerAutosave } from '@/lib/use-answer-autosave';
import { useCountdown } from '@/lib/use-countdown';
import { useReviewMarks } from '@/lib/use-review-marks';
import { usePortalAction } from '@/lib/use-portal-action';
import { saveMockAnswer, submitMockTest } from '@/services';
import type { AnswerChange, MockPassage, MockTestView, Result } from '@/services';

import { MockPaperBar } from './MockPaperBar';
import { MockPassageText } from './MockPassageText';
import { MockQuestionCard } from './MockQuestionCard';
import { MockQuestionIndex } from './MockQuestionIndex';
import { MockSubmitDialog } from './MockSubmitDialog';
import { SIDE_BY_SIDE } from './passage-layout';

// A single test has no written questions, so it gives no way to save text.
const CANNOT_SAVE: Result = { ok: false, error: 'invalidInput' };

/** What the database holds for each question: an option, a written text, or nothing. */
type Saved = Record<string, number | string | null>;

function savedAnswers(questions: MockTestView['questions']): Saved {
  return Object.fromEntries(
    questions.map((question) => [
      question.id,
      question.kind === 'written' ? (question.answerText ?? null) : question.selectedOption,
    ]),
  );
}

type MockTestTakeFormProps = {
  test: MockTestView;
  /** The reading texts, each naming its questions. */
  passages?: MockPassage[];
  /** Seconds left when the page loaded; null when the test has no time limit. */
  secondsLeft?: number | null;
  /** Called once the submit worked, so the page can load the result. */
  /** `lostText`: the time was up before some typed text could be saved. */
  onSubmitted: (result: { lostText: boolean }) => void;
  /** Move focus to the question when the form appears (right after Start). */
  focusOnShow?: boolean;
  /** Where Exit goes; answers are already saved. */
  exitTo?: string;
  /** A component of a mock test saves and submits through its own functions. */
  onSave?: (testId: string, questionId: string, option: number) => Promise<Result>;
  onSubmit?: (testId: string) => Promise<Result<unknown>>;
  /** Saves a written answer. Only a component of a mock test has any. */
  onSaveText?: (testId: string, questionId: string, text: string) => Promise<Result>;
  /** A component may be handed in with nothing answered: it shows no answers afterwards. */
  allowBlank?: boolean;
};

export function MockTestTakeForm({
  test,
  passages = [],
  secondsLeft = null,
  onSubmitted,
  focusOnShow = false,
  exitTo,
  onSave = saveMockAnswer,
  onSubmit = submitMockTest,
  onSaveText,
  allowBlank = false,
}: MockTestTakeFormProps) {
  const [answers, setAnswers] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(test.questions.map((question) => [question.id, question.selectedOption])),
  );
  const [texts, setTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(test.questions.map(({ id, answerText }) => [id, answerText ?? ''])),
  );
  // Written answers whose last save failed, to send again before submitting.
  const unsavedTexts = useRef(new Map<string, string>());
  // What the database holds: the counts use this, so a choice whose save failed stays on screen
  // (AC 28) but counts as unanswered, and the confirmation never says "all answered" over a blank.
  const [saved, setSaved] = useState<Saved>(() => savedAnswers(test.questions));
  const [confirming, setConfirming] = useState(false);
  const [needsAnswer, setNeedsAnswer] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const { marks, toggleMark } = useReviewMarks(test.id);
  const submitAction = usePortalAction();
  const [pageIndex, setPageIndex] = useState(0);
  const headings = useRef(new Map<string, HTMLHeadingElement>());
  // Focus follows a move to another question, so a screen reader hears where it is.
  const [focusRequest, setFocusRequest] = useState<{ id: string; scroll: boolean } | null>(null);
  const timeLeft = useCountdown(secondsLeft);
  const timeUp = timeLeft === 0;
  const autoSubmitted = useRef(false);

  useEffect(() => {
    if (!focusRequest) return;
    // Turning the page opens at its top (the text comes first); only a jump scrolls to a question.
    headings.current.get(focusRequest.id)?.focus({ preventScroll: !focusRequest.scroll });
  }, [focusRequest]);

  const saveText = useCallback(
    async (questionId: string, text: string): Promise<Result> => {
      const result = onSaveText ? await onSaveText(test.id, questionId, text) : CANNOT_SAVE;
      if (result.ok) {
        unsavedTexts.current.delete(questionId);
        setSaved((current) => ({ ...current, [questionId]: text.trim() ? text : null }));
      } else unsavedTexts.current.set(questionId, text);
      return result;
    },
    [test.id, onSaveText],
  );
  const save = useCallback(
    async (questionId: string, change: AnswerChange): Promise<Result> => {
      if ('text' in change) return saveText(questionId, change.text);
      const option = change.option;
      if (option === null) return CANNOT_SAVE;
      const result = await onSave(test.id, questionId, option);
      if (result.ok) setSaved((current) => ({ ...current, [questionId]: option }));
      return result;
    },
    [test.id, onSave, saveText],
  );
  const autosave = useAnswerAutosave(save, MOCK_WRITTEN_SAVE_MAX_WAIT_MS);

  const total = test.questions.length;
  const unanswered = unansweredCount(test.questions, saved);
  const anySaved = unanswered < total;
  const canSubmit = allowBlank || anySaved;
  const pages = testPages(test.questions, passages);
  const page = pages[pageIndex] as (typeof pages)[number];
  const first = page.items[0] as (typeof page.items)[number];
  const firstNumber = first.index + 1;
  const lastNumber = firstNumber + page.items.length - 1;
  const last = pageIndex === pages.length - 1;

  // Runs once, when the time is up: the ref stops a second submit.
  useEffect(() => {
    if (!timeUp || !canSubmit || autoSubmitted.current) return;
    autoSubmitted.current = true;
    setConfirming(false);
    void submit();
    // Not on every `submit` change: only the time running out may trigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeUp, canSubmit]);

  function chooseOption(questionId: string, option: number) {
    setNeedsAnswer(false);
    setAnswers((current) => ({ ...current, [questionId]: option }));
    autosave.saveOption(questionId, option);
  }

  function typeText(questionId: string, text: string) {
    setNeedsAnswer(false);
    setTexts((current) => ({ ...current, [questionId]: text }));
    autosave.saveTextSoon(questionId, text);
  }

  const entries = test.questions.map(({ id }) => ({
    id,
    answered: saved[id] != null,
    marked: marks.has(id),
  }));

  function goToPage(newPage: number, questionId?: string) {
    setShowGrid(false);
    setConfirming(false);
    setPageIndex(newPage);
    const target = questionId ?? pages[newPage]?.items[0]?.question.id;
    if (target) setFocusRequest({ id: target, scroll: questionId !== undefined });
  }

  /** Goes to a question by its place in the whole test (0 based). */
  function goTo(questionIndex: number) {
    const questionId = test.questions[questionIndex]?.id;
    const found = pages.findIndex((entry) =>
      entry.items.some((item) => item.index === questionIndex),
    );
    if (questionId && found >= 0) goToPage(found, questionId);
  }

  function askToSubmit() {
    const anyChosen = allowBlank || Object.values(answers).some((option) => option != null);
    setNeedsAnswer(!anyChosen);
    if (anyChosen) setConfirming(true);
  }

  function timeUpMessage(sendable: boolean, failed: boolean) {
    if (!sendable) return MOCK_PAPER.timeUpNothing;
    return failed ? MOCK_PAPER.timeUpFailed : MOCK_PAPER.timeUpSubmitting;
  }

  async function submit() {
    setConfirming(false);
    let lostText = false;
    const done = await submitAction.run(async () => {
      await autosave.flushAll();
      for (const [questionId, text] of [...unsavedTexts.current]) {
        const again = await saveText(questionId, text);
        // Handing in would lose what was typed. With the time gone there is nothing to wait for.
        if (!again.ok && !timeUp) return again;
        if (!again.ok) lostText = true;
      }
      return onSubmit(test.id);
    });
    if (done) onSubmitted({ lostText });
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
            if (focusOnShow)
              headings.current.get(first.question.id)?.focus({ preventScroll: true });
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
        <Box
          sx={{
            width: '100%',
            maxWidth: 900,
            ...(page.passage && { [SIDE_BY_SIDE]: { maxWidth: 1320 } }),
            mx: 'auto',
            px: 1.5,
            pt: 1.5,
          }}
        >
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

        <Box sx={{ width: '100%', maxWidth: 900, mx: 'auto', px: 1.5 }}>
          <Box sx={{ display: 'grid', gap: 1, pt: 1 }}>
            <Box aria-live="polite">
              {timeLeft !== null && MOCK_PAPER.warnings[timeLeft] && (
                <Alert severity="warning">{MOCK_PAPER.warnings[timeLeft]}</Alert>
              )}
            </Box>
            {timeUp && (
              <Alert severity="warning">
                {timeUpMessage(canSubmit, submitAction.error !== '')}
              </Alert>
            )}
            {autosave.lastError && (
              <Alert severity="error">
                {autosave.lastError !== 'network'
                  ? PORTAL_ERRORS[autosave.lastError]
                  : unsavedTexts.current.size > 0
                    ? MOCK_WRITTEN_ANSWER.saveFailed
                    : MOCK_TAKE_PAGE.saveFailed}
              </Alert>
            )}
            {needsAnswer && <Alert severity="error">{PORTAL_ERRORS.mockNoAnswers}</Alert>}
            {submitAction.error && <Alert severity="error">{submitAction.error}</Alert>}
          </Box>
        </Box>

        {/* Keyed by page, so each one opens at its top. */}
        <Box
          key={first.question.id}
          sx={{
            flexGrow: 1,
            minHeight: 0,
            overflowY: 'auto',
            px: 1.5,
            py: 1.5,
            // Side by side, the two halves scroll instead of the screen.
            ...(page.passage && {
              [SIDE_BY_SIDE]: { overflow: 'hidden', display: 'flex', flexDirection: 'column' },
            }),
          }}
        >
          {/* A reading text and its questions: one section, or two halves on a laptop. */}
          <Box
            sx={{
              width: '100%',
              maxWidth: 876,
              mx: 'auto',
              display: 'grid',
              gap: 2,
              ...(page.passage && {
                bgcolor: 'var(--color-surface)',
                border: '1.5px solid var(--color-bg-inverse)',
                borderRadius: 3,
                p: { xs: 1, sm: 2 },
                [SIDE_BY_SIDE]: {
                  flex: 1,
                  minHeight: 0,
                  maxWidth: 1296,
                  gridTemplateColumns: '1fr 1fr',
                  gridTemplateRows: 'minmax(0, 1fr)',
                  bgcolor: 'transparent',
                  border: 0,
                  p: 0,
                },
              }),
            }}
          >
            {page.passage && (
              <Box
                sx={{
                  [SIDE_BY_SIDE]: {
                    overflowY: 'auto',
                    bgcolor: 'var(--color-surface)',
                    border: '1.5px solid var(--color-bg-inverse)',
                    borderRadius: 3,
                    p: 1,
                  },
                }}
              >
                <MockPassageText passage={page.passage} first={firstNumber} last={lastNumber} />
              </Box>
            )}
            <Box
              sx={{
                display: 'grid',
                gap: 2,
                alignContent: 'start',
                // Cards keep their own height, or a fixed-height column squashes them.
                gridAutoRows: 'max-content',
                ...(page.passage && { [SIDE_BY_SIDE]: { overflowY: 'auto', minHeight: 0 } }),
              }}
            >
              {page.items.map(({ question, index }) => (
                <MockQuestionCard
                  key={question.id}
                  headingRef={(node) => {
                    if (node) headings.current.set(question.id, node);
                    else headings.current.delete(question.id);
                  }}
                  besideText={page.passage !== null}
                  number={index + 1}
                  total={total}
                  question={question}
                  selected={answers[question.id] ?? null}
                  saveState={autosave.states[question.id]}
                  disabled={timeUp}
                  marked={marks.has(question.id)}
                  onToggleMark={() => toggleMark(question.id)}
                  onOption={(option) => chooseOption(question.id, option)}
                  text={texts[question.id] ?? ''}
                  onText={(text) => typeText(question.id, text)}
                  onTextBlur={() => void autosave.flushText(question.id)}
                />
              ))}
              {last && (
                <Typography sx={{ textAlign: 'center' }} color="textSecondary">
                  {MOCK_PAPER.endOfTest}
                </Typography>
              )}
            </Box>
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
              disabled={pageIndex === 0}
              onClick={() => goToPage(pageIndex - 1)}
            >
              {MOCK_TAKE_PAGE.previous}
            </Button>
            <Typography sx={{ fontWeight: 700 }}>
              {page.items.length === 1
                ? MOCK_TAKE_PAGE.questionOf(firstNumber, total)
                : MOCK_PAPER.questionRange(firstNumber, lastNumber, total)}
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
              <Button variant="contained" size="large" onClick={() => goToPage(pageIndex + 1)}>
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
