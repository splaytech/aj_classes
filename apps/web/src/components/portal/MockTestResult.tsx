// The result of a submitted mock test (design §4.4): marks earned out of marks available, then
// each question with the person's choice, the correct option and the explanation. While a test with a closing
// date is still open the last two are held. Only shown for `submitted`.

import Alert from '@mui/material/Alert';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useRef } from 'react';

import { MOCK_FIGURE, MOCK_PAPER, MOCK_RESULT } from '@/constants';
import { formatDateTime } from '@/lib/format';
import { mockScoreText, testPages } from '@/lib/mock-tests';
import { optionLetter } from '@/lib/questions';
import type { MockPassage, MockTakeQuestion, MockTestView } from '@/services';

import { MockFigure } from './MockFigure';
import { MockPassageText } from './MockPassageText';
import { MockPrompt } from './MockPrompt';
import { SectionCard } from './Panels';
import { MockPassChip } from './MockTestStatusChips';

type MockTestResultProps = {
  test: MockTestView;
  passages?: MockPassage[];
  /** Move focus to the result heading when it appears (right after Submit). */
  focusOnShow?: boolean;
};

export function MockTestResult({ test, passages = [], focusOnShow = false }: MockTestResultProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusOnShow) headingRef.current?.focus();
  }, [focusOnShow]);

  return (
    <Stack spacing={4}>
      <SectionCard title={MOCK_RESULT.heading} headingRef={headingRef}>
        {test.score !== null && test.total !== null && test.percentage !== null && (
          <Stack
            direction="row"
            spacing={2}
            sx={{ alignItems: 'center', flexWrap: 'wrap' }}
            useFlexGap
          >
            <Typography variant="h5" component="p" sx={{ fontWeight: 700 }}>
              {mockScoreText(test.score, test.total, test.percentage)}
            </Typography>
            <MockPassChip passed={test.passed} />
          </Stack>
        )}
        <Standing test={test} />
      </SectionCard>

      <SectionCard title={MOCK_RESULT.answersHeading}>
        <Stack spacing={3}>
          {test.answersHeld && test.closesAt && (
            <Alert severity="info">{MOCK_RESULT.answersHeld(formatDateTime(test.closesAt))}</Alert>
          )}
          {testPages(test.questions, passages).map(({ passage, items }) => (
            <Stack spacing={3} key={items[0]?.question.id}>
              {passage && (
                // Closed by default: the answers are what people came to see.
                <details>
                  <summary>{MOCK_PAPER.textLabel(passage.title)}</summary>
                  <MockPassageText
                    passage={passage}
                    first={(items[0]?.index ?? 0) + 1}
                    last={(items.at(-1)?.index ?? 0) + 1}
                  />
                </details>
              )}
              {items.map(({ question, index }) => (
                <ResultQuestion
                  key={question.id}
                  number={index + 1}
                  question={question}
                  answersHeld={test.answersHeld}
                />
              ))}
            </Stack>
          ))}
        </Stack>
      </SectionCard>
    </Stack>
  );
}

/**
 * The line comparing the taker with others. Nothing at 0%, and nothing on a closed test that never
 * got enough takers.
 */
function Standing({ test }: { test: MockTestView }) {
  // Answers are held only while a closing date is still ahead.
  const closed = test.closesAt !== null && !test.answersHeld;
  const { percentile } = test;

  if (percentile === null) {
    return closed ? null : (
      <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
        {MOCK_RESULT.percentilePending}
      </Typography>
    );
  }
  if (percentile === 0) return null;
  return (
    <Typography sx={{ mt: 1 }}>
      {closed ? MOCK_RESULT.percentile(percentile) : MOCK_RESULT.percentileSoFar(percentile)}
    </Typography>
  );
}

/** "B  Option text", or "No answer." when the question was left blank. */
function chosenText(question: MockTakeQuestion, option: number | null | undefined): string {
  const text = option == null ? undefined : question.options[option];
  return option == null || text === undefined
    ? MOCK_RESULT.noAnswer
    : MOCK_RESULT.choice(optionLetter(option), text);
}

type ResultQuestionProps = {
  number: number;
  question: MockTakeQuestion;
  answersHeld: boolean;
};

function ResultQuestion({ number, question, answersHeld }: ResultQuestionProps) {
  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Stack spacing={1.5}>
        <Typography component="h3" sx={{ fontWeight: 700 }}>
          {MOCK_RESULT.question(number)}
        </Typography>
        <MockPrompt text={question.prompt} />
        {question.figure && <MockFigure url={question.figure.url} alt={MOCK_FIGURE.alt(number)} />}
        {typeof question.marksEarned === 'number' && (
          <Typography variant="body2" color="textSecondary">
            {MOCK_RESULT.questionMarks(question.marksEarned, question.marks)}
          </Typography>
        )}
        <Typography sx={{ overflowWrap: 'anywhere' }}>
          {MOCK_RESULT.line(MOCK_RESULT.yourAnswer, chosenText(question, question.selectedOption))}
        </Typography>
        {!answersHeld && (
          <Typography sx={{ overflowWrap: 'anywhere' }}>
            {MOCK_RESULT.line(
              MOCK_RESULT.correctAnswer,
              chosenText(question, question.correctOption),
            )}
          </Typography>
        )}
        {question.explanation && (
          <Typography
            variant="body2"
            color="textSecondary"
            sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}
          >
            {MOCK_RESULT.line(MOCK_RESULT.explanation, question.explanation)}
          </Typography>
        )}
      </Stack>
    </Paper>
  );
}
