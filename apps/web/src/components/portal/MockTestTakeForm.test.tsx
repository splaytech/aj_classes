import { render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MOCK_PAPER, MOCK_TAKE_PAGE, PORTAL_ERRORS } from '@/constants';
import { saveMockAnswer, submitMockTest } from '@/services';
import type { MockTestView } from '@/services';
import { setupUser } from '@/test/user';

import { MockTestTakeForm } from './MockTestTakeForm';

vi.mock('@/services', () => ({ saveMockAnswer: vi.fn(), submitMockTest: vi.fn() }));

// Stored positions have a gap (2 was deleted): the screen still counts 1, 2, 3.
const TEST: MockTestView = {
  id: 't1',
  title: 'Year 7 Maths',
  instructions: '',
  status: 'in_progress',
  questionCount: 3,
  totalMarks: 3,
  passMark: null,
  score: null,
  total: null,
  percentage: null,
  passed: null,
  tags: { subject: 'maths', stream: 'naplan', yearLevels: [], anyYear: true },
  needsCode: false,
  locked: false,
  percentile: null,
  closesAt: null,
  answersHeld: false,
  questions: [
    {
      id: 'q1',
      position: 1,
      prompt: 'First?',
      options: ['Yes', 'No'],
      marks: 1,
      selectedOption: null,
    },
    {
      id: 'q2',
      position: 3,
      prompt: 'Second?',
      options: ['Red', 'Blue'],
      marks: 1,
      selectedOption: 1,
    },
    {
      id: 'q3',
      position: 4,
      prompt: 'Third?',
      options: ['Up', 'Down'],
      marks: 1,
      selectedOption: null,
    },
  ],
};

function nextButton() {
  return screen.getByRole('button', { name: MOCK_TAKE_PAGE.next });
}

function renderForm(test = TEST) {
  const onSubmitted = vi.fn();
  render(<MockTestTakeForm test={test} onSubmitted={onSubmitted} />);
  return onSubmitted;
}

beforeEach(() => {
  localStorage.clear();
  vi.mocked(saveMockAnswer).mockReset();
  vi.mocked(submitMockTest).mockReset();
});

describe('MockTestTakeForm', () => {
  it('shows one question per page, numbered by order, as a labelled radio group', async () => {
    const user = setupUser();
    renderForm();

    expect(screen.getAllByRole('radiogroup')).toHaveLength(1);
    const group = screen.getByRole('radiogroup', { name: 'First?' });
    expect(within(group).getAllByRole('radio')).toHaveLength(2);
    expect(screen.getByRole('button', { name: MOCK_TAKE_PAGE.previous })).toBeDisabled();
    expect(screen.queryByRole('timer')).toBeNull();

    await user.click(nextButton());
    // The second question has stored position 3, but it is the second on screen.
    expect(screen.getByRole('heading', { name: MOCK_TAKE_PAGE.questionOf(2, 3) })).toHaveFocus();
    expect(screen.queryByText('First?')).toBeNull();
    await user.click(screen.getByRole('button', { name: MOCK_TAKE_PAGE.previous }));
    expect(screen.getByRole('radiogroup', { name: 'First?' })).toBeVisible();
  });

  it('jumps to a question from the grid, which says which are answered', async () => {
    const user = setupUser();
    renderForm();

    await user.click(screen.getByRole('button', { name: MOCK_PAPER.showGrid }));
    expect(screen.getByRole('button', { name: MOCK_PAPER.jump(2, true) })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: MOCK_PAPER.jump(3, false) }));

    expect(screen.getByRole('radiogroup', { name: 'Third?' })).toBeVisible();
    expect(screen.queryByRole('button', { name: MOCK_TAKE_PAGE.next })).toBeNull();
    expect(screen.queryByRole('navigation', { name: MOCK_PAPER.gridLabel })).toBeNull();
  });

  it('marks a question for review, shows it in the index and keeps it after a reload', async () => {
    const user = setupUser();
    const first = render(<MockTestTakeForm test={TEST} onSubmitted={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: MOCK_PAPER.mark }));
    expect(screen.getByRole('button', { name: MOCK_PAPER.marked })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    first.unmount();
    renderForm();

    await user.click(screen.getByRole('button', { name: MOCK_TAKE_PAGE.submit }));
    const dialog = await screen.findByRole('dialog', { name: MOCK_TAKE_PAGE.confirmSubmitTitle });
    expect(within(dialog).getByText(MOCK_PAPER.legendReview(1))).toBeInTheDocument();
    expect(within(dialog).getByText(MOCK_PAPER.legendPending(2))).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: MOCK_PAPER.jump(1, false, true) }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: MOCK_TAKE_PAGE.confirmSubmitTitle })).toBeNull(),
    );
  });

  it('puts a reading text and all its questions on one screen', async () => {
    const user = setupUser();
    const passage = {
      id: 'p1',
      kind: 'prose' as const,
      title: 'The Text',
      byline: 'by someone',
      body: 'A paragraph.',
      source: '',
      questionIds: ['q1', 'q2'],
    };
    render(<MockTestTakeForm test={TEST} passages={[passage]} onSubmitted={vi.fn()} />);

    expect(
      screen.getByRole('article', { name: MOCK_PAPER.textLabel('The Text') }),
    ).toHaveTextContent('A paragraph.');
    expect(screen.getByRole('radiogroup', { name: 'First?' })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Second?' })).toBeInTheDocument();
    expect(screen.getByText(MOCK_PAPER.questionRange(1, 2, 3))).toBeInTheDocument();

    await user.click(nextButton());
    expect(screen.queryByRole('article')).toBeNull();
    expect(screen.getByRole('radiogroup', { name: 'Third?' })).toBeInTheDocument();
  });

  it('shows the time left', () => {
    render(<MockTestTakeForm test={TEST} secondsLeft={125} onSubmitted={vi.fn()} />);
    expect(screen.getByRole('timer')).toHaveTextContent('2:05');
  });

  it('submits the saved answers by itself when the time is up', async () => {
    vi.mocked(submitMockTest).mockResolvedValue({
      ok: true,
      data: { score: 1, total: 3, percentage: 33, passed: null },
    });
    const onSubmitted = vi.fn();
    render(<MockTestTakeForm test={TEST} secondsLeft={0} onSubmitted={onSubmitted} />);

    await waitFor(() => expect(onSubmitted).toHaveBeenCalledTimes(1));
    expect(submitMockTest).toHaveBeenCalledWith('t1');
  });

  it('wraps a long unbroken option and prompt so they cannot widen the page (BUG-5)', () => {
    const long = 'w'.repeat(300);
    renderForm({
      ...TEST,
      questions: [{ ...TEST.questions[0]!, prompt: long, options: [long, 'No'] }],
    });

    expect(screen.getByText(long, { selector: 'div' })).toHaveStyle({ overflowWrap: 'anywhere' });
    expect(screen.getByText(long, { selector: 'span' })).toHaveStyle({ overflowWrap: 'anywhere' });
  });

  it('shows an option saved earlier as chosen, and counts it as answered (AC 27)', async () => {
    const user = setupUser();
    renderForm();

    expect(screen.getByText(MOCK_TAKE_PAGE.answered(1, 3))).toBeInTheDocument();
    await user.click(nextButton());
    expect(screen.getByRole('radio', { name: /Blue/ })).toBeChecked();
  });

  it('saves a chosen option straight away, with no save button (AC 28)', async () => {
    vi.mocked(saveMockAnswer).mockResolvedValue({ ok: true, data: undefined });
    const user = setupUser();
    renderForm();

    await user.click(screen.getByRole('radio', { name: /No/ }));

    expect(saveMockAnswer).toHaveBeenCalledWith('t1', 'q1', 1);
    expect(await screen.findByText(MOCK_TAKE_PAGE.saved)).toBeInTheDocument();
    expect(screen.getByText(MOCK_TAKE_PAGE.answered(2, 3))).toBeInTheDocument();
  });

  it('keeps the chosen option on screen when the save fails, and says so plainly (AC 28)', async () => {
    vi.mocked(saveMockAnswer).mockResolvedValue({ ok: false, error: 'network' });
    const user = setupUser();
    renderForm();

    await user.click(screen.getByRole('radio', { name: /Yes/ }));

    expect(await screen.findByText(MOCK_TAKE_PAGE.saveFailed)).toBeInTheDocument();
    expect(screen.getByText(MOCK_TAKE_PAGE.notSaved)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Yes/ })).toBeChecked();
  });

  it('counts a choice whose save failed as unanswered in the submit confirmation (L-8, F-6)', async () => {
    vi.mocked(saveMockAnswer).mockResolvedValue({ ok: false, error: 'network' });
    const user = setupUser();
    renderForm({
      ...TEST,
      questions: [
        {
          id: 'q1',
          position: 1,
          prompt: 'First?',
          options: ['Yes', 'No'],
          marks: 1,
          selectedOption: null,
        },
        {
          id: 'q2',
          position: 2,
          prompt: 'Second?',
          options: ['Red', 'Blue'],
          marks: 1,
          selectedOption: 1,
        },
      ],
    });

    await user.click(screen.getByRole('radio', { name: /Yes/ }));
    expect(await screen.findByText(MOCK_TAKE_PAGE.saveFailed)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Yes/ })).toBeChecked();
    expect(screen.getByText(MOCK_TAKE_PAGE.answered(1, 2))).toBeInTheDocument();

    await user.click(
      screen.getAllByRole('button', { name: MOCK_TAKE_PAGE.submit })[0] as HTMLElement,
    );
    const dialog = await screen.findByRole('dialog', { name: MOCK_TAKE_PAGE.confirmSubmitTitle });
    expect(dialog).toHaveTextContent(MOCK_TAKE_PAGE.confirmSubmitText(1));
  });

  it('shows the database reason when a save is refused', async () => {
    vi.mocked(saveMockAnswer).mockResolvedValue({ ok: false, error: 'alreadySubmitted' });
    const user = setupUser();
    renderForm();

    await user.click(screen.getByRole('radio', { name: /Yes/ }));

    expect(await screen.findByText(PORTAL_ERRORS.alreadySubmitted)).toBeInTheDocument();
  });

  it('counts the blank questions in the submit confirmation, and sends nothing yet (AC 30)', async () => {
    const user = setupUser();
    renderForm();

    await user.click(
      screen.getAllByRole('button', { name: MOCK_TAKE_PAGE.submit })[0] as HTMLElement,
    );

    const dialog = await screen.findByRole('dialog', { name: MOCK_TAKE_PAGE.confirmSubmitTitle });
    expect(dialog).toHaveTextContent(MOCK_TAKE_PAGE.confirmSubmitText(2));
    expect(dialog).toHaveTextContent('2 questions aren’t answered yet and will count as incorrect');
    expect(submitMockTest).not.toHaveBeenCalled();
  });

  it('submits after the confirmation and tells the page', async () => {
    vi.mocked(submitMockTest).mockResolvedValue({
      ok: true,
      data: { score: 1, total: 3, percentage: 33, passed: null },
    });
    const user = setupUser();
    const onSubmitted = renderForm();

    await user.click(
      screen.getAllByRole('button', { name: MOCK_TAKE_PAGE.submit })[0] as HTMLElement,
    );
    const dialog = await screen.findByRole('dialog', { name: MOCK_TAKE_PAGE.confirmSubmitTitle });
    await user.click(within(dialog).getByRole('button', { name: MOCK_TAKE_PAGE.submit }));

    await waitFor(() => expect(onSubmitted).toHaveBeenCalledTimes(1));
    expect(submitMockTest).toHaveBeenCalledWith('t1');
  });

  it('stays on the question and shows the reason when the submit fails', async () => {
    vi.mocked(submitMockTest).mockResolvedValue({ ok: false, error: 'mockNotStarted' });
    const user = setupUser();
    const onSubmitted = renderForm();

    await user.click(
      screen.getAllByRole('button', { name: MOCK_TAKE_PAGE.submit })[0] as HTMLElement,
    );
    const dialog = await screen.findByRole('dialog', { name: MOCK_TAKE_PAGE.confirmSubmitTitle });
    await user.click(within(dialog).getByRole('button', { name: MOCK_TAKE_PAGE.submit }));

    expect(await screen.findByText(PORTAL_ERRORS.mockNotStarted)).toBeInTheDocument();
    expect(onSubmitted).not.toHaveBeenCalled();
    expect(await screen.findByRole('radiogroup', { name: 'First?' })).toBeVisible();
  });
});

describe('MockTestTakeForm, nothing answered (L-6, docs/delivery/2026-12-03-mock-test-codes)', () => {
  const BLANK: MockTestView = {
    ...TEST,
    questions: TEST.questions.map((question) => ({ ...question, selectedOption: null })),
  };

  it('asks for an answer instead of opening the submit confirmation', async () => {
    const user = setupUser();
    renderForm(BLANK);

    await user.click(
      screen.getAllByRole('button', { name: MOCK_TAKE_PAGE.submit })[0] as HTMLElement,
    );

    expect(await screen.findByText(PORTAL_ERRORS.mockNoAnswers)).toBeInTheDocument();
    expect(
      screen.queryByRole('dialog', { name: MOCK_TAKE_PAGE.confirmSubmitTitle }),
    ).not.toBeInTheDocument();
    expect(submitMockTest).not.toHaveBeenCalled();
  });

  it('clears the message once an option is chosen, and then Submit asks to confirm', async () => {
    vi.mocked(saveMockAnswer).mockResolvedValue({ ok: true, data: undefined });
    const user = setupUser();
    renderForm(BLANK);

    await user.click(
      screen.getAllByRole('button', { name: MOCK_TAKE_PAGE.submit })[0] as HTMLElement,
    );
    await user.click(screen.getAllByRole('radio')[0] as HTMLElement);

    expect(screen.queryByText(PORTAL_ERRORS.mockNoAnswers)).not.toBeInTheDocument();
    await user.click(
      screen.getAllByRole('button', { name: MOCK_TAKE_PAGE.submit })[0] as HTMLElement,
    );
    expect(
      await screen.findByRole('dialog', { name: MOCK_TAKE_PAGE.confirmSubmitTitle }),
    ).toBeInTheDocument();
  });
});
