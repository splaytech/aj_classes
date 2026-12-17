// Each question of a marked paper: the person's choice, the correct option and the explanation,
// with the reading text above its questions. Used by a single test's result and by each component
// of a mock test with components.

import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { MOCK_FIGURE, MOCK_PAPER, MOCK_RESULT, MOCK_WRITTEN_ANSWER } from '@/constants';
import { testPages } from '@/lib/mock-tests';
import { optionLetter } from '@/lib/questions';
import type { MockPassage, MockTakeQuestion } from '@/services';

import { MockFigure } from './MockFigure';
import { MockPassageText } from './MockPassageText';
import { MockPrompt } from './MockPrompt';

type MockResultQuestionsProps = {
  questions: MockTakeQuestion[];
  passages: MockPassage[];
  answersHeld: boolean;
};

export function MockResultQuestions({
  questions,
  passages,
  answersHeld,
}: MockResultQuestionsProps) {
  return (
    <Stack spacing={3}>
      {testPages(questions, passages).map(({ passage, items }) => (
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
              answersHeld={answersHeld}
            />
          ))}
        </Stack>
      ))}
    </Stack>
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
        {question.kind === 'written' ? (
          <MockWrittenResult question={question} />
        ) : (
          <ChoiceAnswer question={question} answersHeld={answersHeld} />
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

function ChoiceAnswer({ question, answersHeld }: Omit<ResultQuestionProps, 'number'>) {
  return (
    <>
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
    </>
  );
}

/** What they typed, the mark it got and what the teacher said. */
function MockWrittenResult({ question }: { question: MockTakeQuestion }) {
  return (
    <>
      {typeof question.awardedMarks === 'number' && (
        <Typography sx={{ fontWeight: 700 }}>
          {MOCK_WRITTEN_ANSWER.marks(question.awardedMarks, question.marks)}
        </Typography>
      )}
      <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
        {MOCK_RESULT.line(MOCK_RESULT.yourAnswer, question.answerText ?? MOCK_RESULT.noAnswer)}
      </Typography>
      {question.markerComment && (
        <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
          {MOCK_RESULT.line(MOCK_WRITTEN_ANSWER.comment, question.markerComment)}
        </Typography>
      )}
    </>
  );
}
