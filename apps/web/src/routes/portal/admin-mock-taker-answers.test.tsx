import { render, screen, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { MOCK_QUESTION_LIST, MOCK_TAKER_ANSWERS, adminMockTakerAnswersPath } from '@/constants';
import type { MockTakerAnswers, MockTakerQuestion, Result } from '@/services';
import { setupUser } from '@/test/user';

import AdminMockTakerAnswersPage from './admin-mock-taker-answers';

vi.mock('@/services', () => ({ getMockTakerAnswers: vi.fn() }));

const RIGHT: MockTakerQuestion = {
  id: 'q1',
  number: 1,
  prompt: 'What is 2 + 2?',
  passage: null,
  options: ['three', 'four'],
  correctOption: 1,
  explanation: '',
  marks: 1,
  selectedOption: 1,
  answerText: null,
  comment: '',
  marksEarned: 1,
};
const WRONG: MockTakerQuestion = {
  ...RIGHT,
  id: 'q2',
  number: 2,
  explanation: 'Count on',
  selectedOption: 0,
  marksEarned: 0,
};
const BLANK: MockTakerQuestion = { ...WRONG, id: 'q3', number: 3, selectedOption: null };

const ANSWERS: MockTakerAnswers = {
  examId: 'e1',
  title: 'Year 5 test',
  name: 'Sam Lee',
  components: [
    {
      id: 'c1',
      title: 'Numeracy',
      status: 'submitted',
      score: 1,
      total: 3,
      questions: [RIGHT, WRONG, BLANK],
    },
    { id: 'c2', title: 'Reading', status: 'in_progress', score: null, total: null, questions: [] },
  ],
};

function renderAnswers(loaded: Result<MockTakerAnswers> = { ok: true, data: ANSWERS }) {
  const path = adminMockTakerAnswersPath('e1', 't1');
  const Stub = createRoutesStub([
    { path, Component: AdminMockTakerAnswersPage, loader: () => loaded },
  ]);
  render(<Stub initialEntries={[path]} />);
}

function question(number: number) {
  return screen.getByRole('region', { name: MOCK_QUESTION_LIST.number(number) });
}

describe('admin page of one person’s answers', () => {
  it('shows the marks for each component', async () => {
    renderAnswers();

    expect(await screen.findByRole('heading', { name: 'Sam Lee' })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Numeracy/ })).toHaveTextContent('1 of 3 (33.3%)111');
    expect(screen.getByRole('row', { name: /Reading/ })).toHaveTextContent('In progress');
  });

  it('counts partly correct answers, in a column only there when needed', async () => {
    const partly = { ...BLANK, id: 'q4', number: 4, marks: 5, answerText: 'Mine', marksEarned: 2 };
    const [numeracy] = ANSWERS.components;
    renderAnswers({
      ok: true,
      data: {
        ...ANSWERS,
        components: [
          { ...numeracy!, score: 3, total: 8, questions: [RIGHT, WRONG, BLANK, partly] },
        ],
      },
    });

    expect(
      await screen.findByRole('columnheader', { name: MOCK_TAKER_ANSWERS.outcomes.partly }),
    ).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Numeracy/ })).toHaveTextContent('3 of 8 (37.5%)1111');
  });

  it('marks the chosen and the correct answer of every question', async () => {
    renderAnswers();
    await screen.findByRole('heading', { name: 'Sam Lee' });

    const [three, four] = within(question(2)).getAllByRole('listitem');
    expect(three).toHaveTextContent(`three${MOCK_TAKER_ANSWERS.chosen}`);
    expect(four).toHaveTextContent(`four${MOCK_QUESTION_LIST.correct}`);
    expect(question(2)).toHaveTextContent('Incorrect0 of 1 marks');
    expect(question(1)).toHaveTextContent(
      `four${MOCK_TAKER_ANSWERS.chosen}${MOCK_QUESTION_LIST.correct}`,
    );
    expect(question(3)).toHaveTextContent(MOCK_TAKER_ANSWERS.outcomes.blank);
    expect(question(3)).not.toHaveTextContent(MOCK_TAKER_ANSWERS.chosen);
  });

  it('can leave out the questions with full marks', async () => {
    const user = setupUser();
    renderAnswers();

    await user.click(await screen.findByLabelText(MOCK_TAKER_ANSWERS.onlyMistakes));

    expect(screen.queryByText(MOCK_QUESTION_LIST.number(1))).not.toBeInTheDocument();
    expect(question(2)).toBeInTheDocument();
    expect(question(3)).toBeInTheDocument();
  });

  it('shows a reading text once, before its first question', async () => {
    const passage = {
      id: 'p1',
      kind: 'prose' as const,
      title: 'The Kite',
      byline: '',
      body: 'It flew.',
      source: '',
      questionIds: ['q1', 'q2'],
      first: 1,
      last: 2,
    };
    const [numeracy, reading] = ANSWERS.components;
    renderAnswers({
      ok: true,
      data: {
        ...ANSWERS,
        components: [
          { ...numeracy!, questions: [{ ...RIGHT, passage }, { ...WRONG, passage }, BLANK] },
          reading!,
        ],
      },
    });

    expect(await screen.findAllByText('It flew.')).toHaveLength(1);
  });

  it('says so when nothing is submitted yet', async () => {
    renderAnswers({
      ok: true,
      data: { ...ANSWERS, components: ANSWERS.components.slice(1) },
    });

    expect(await screen.findByText(MOCK_TAKER_ANSWERS.nothingSubmitted)).toBeInTheDocument();
    expect(screen.queryByLabelText(MOCK_TAKER_ANSWERS.onlyMistakes)).not.toBeInTheDocument();
  });

  it('shows not found for someone who didn’t take it', async () => {
    renderAnswers({ ok: false, error: 'notFound' });

    expect(await screen.findByRole('heading')).toHaveTextContent(/not found|can’t find/i);
  });
});
