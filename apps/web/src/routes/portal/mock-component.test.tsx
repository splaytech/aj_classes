import { render, screen, within } from '@testing-library/react';
import { createRoutesStub, useLocation } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { MOCK_TAKE_PAGE, MOCK_WRITTEN_ANSWER, mockComponentPath, mockExamPath } from '@/constants';
import { saveMockComponentText, submitMockComponent, submitMockTest } from '@/services';
import type { MockComponentView } from '@/services';
import { setupUser } from '@/test/user';

import MockComponentPage from './mock-component';

vi.mock('@/services', () => ({
  getMockComponentPassages: vi.fn(),
  getMyMockComponent: vi.fn(),
  saveMockAnswer: vi.fn(),
  saveMockComponentAnswer: vi.fn(),
  saveMockComponentText: vi.fn(),
  submitMockComponent: vi.fn(),
  submitMockTest: vi.fn(),
}));

const PAPER: MockComponentView = {
  id: 'c1',
  examId: 'e1',
  secondsLeft: 600,
  title: 'Maths',
  instructions: '',
  status: 'in_progress',
  questionCount: 1,
  totalMarks: 1,
  passMark: null,
  score: null,
  total: null,
  percentage: null,
  passed: null,
  percentile: null,
  tags: { subject: null, stream: null, yearLevels: [], anyYear: false },
  needsCode: false,
  locked: false,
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
  ],
};

function renderPaper(paper: MockComponentView) {
  const path = mockComponentPath('student', 'e1', 'c1');
  const Stub = createRoutesStub([
    { path, Component: MockComponentPage, loader: () => ({ ok: true, data: paper, passages: [] }) },
    {
      path: mockExamPath('student', 'e1'),
      Component: () => {
        const state = useLocation().state as { lostText?: boolean } | null;
        return state?.lostText ? 'text lost' : 'exam page';
      },
    },
  ]);
  render(<Stub initialEntries={[path]} />);
}

describe('the paper of a component', () => {
  it('can be handed in blank, through the component function, and goes back', async () => {
    vi.mocked(submitMockComponent).mockResolvedValue({ ok: true, data: undefined });
    const user = setupUser();
    renderPaper(PAPER);

    const buttons = await screen.findAllByRole('button', { name: MOCK_TAKE_PAGE.submit });
    await user.click(buttons[0]!);
    const dialog = await screen.findByRole('dialog', {
      name: MOCK_TAKE_PAGE.confirmSubmitTitle,
    });
    await user.click(within(dialog).getByRole('button', { name: MOCK_TAKE_PAGE.submit }));

    expect(await screen.findByText('exam page')).toBeInTheDocument();
    expect(submitMockComponent).toHaveBeenCalledWith('c1');
    expect(submitMockTest).not.toHaveBeenCalled();
  });

  it('goes back to the mock test once it is submitted', async () => {
    renderPaper({ ...PAPER, status: 'submitted', questions: [], secondsLeft: null });

    expect(await screen.findByText('exam page')).toBeInTheDocument();
  });
});

const WRITTEN: MockComponentView = {
  ...PAPER,
  questions: [
    {
      id: 'q2',
      position: 1,
      prompt: 'Write a story.',
      options: [],
      marks: 10,
      selectedOption: null,
      kind: 'written',
      wordLimit: 3,
      answerText: 'Once upon',
    },
  ],
};

async function handIn(user: ReturnType<typeof setupUser>) {
  const buttons = await screen.findAllByRole('button', { name: MOCK_TAKE_PAGE.submit });
  await user.click(buttons[0]!);
  const dialog = await screen.findByRole('dialog', { name: MOCK_TAKE_PAGE.confirmSubmitTitle });
  await user.click(within(dialog).getByRole('button', { name: MOCK_TAKE_PAGE.submit }));
}

describe('a written question', () => {
  it('keeps the saved text, counts words against the limit and saves before handing in', async () => {
    vi.mocked(saveMockComponentText).mockResolvedValue({ ok: true, data: undefined });
    vi.mocked(submitMockComponent).mockResolvedValue({ ok: true, data: undefined });
    const user = setupUser();
    renderPaper(WRITTEN);

    const box = await screen.findByRole('textbox', { name: 'Write a story.' });
    expect(box).toHaveValue('Once upon');
    expect(screen.getByText(MOCK_WRITTEN_ANSWER.countOfLimit(2, 3))).toBeInTheDocument();
    await user.type(box, ' a time');
    expect(screen.getByText(MOCK_WRITTEN_ANSWER.over(1), { exact: false })).toBeInTheDocument();

    await handIn(user);

    expect(await screen.findByText('exam page')).toBeInTheDocument();
    expect(saveMockComponentText).toHaveBeenLastCalledWith('c1', 'q2', 'Once upon a time');
  });

  it('is not handed in while the typed text can’t be saved', async () => {
    vi.mocked(submitMockComponent).mockClear();
    vi.mocked(saveMockComponentText).mockResolvedValue({ ok: false, error: 'network' });
    const user = setupUser();
    renderPaper(WRITTEN);

    await user.type(await screen.findByRole('textbox', { name: 'Write a story.' }), ' more');
    await handIn(user);

    expect(await screen.findByText(MOCK_WRITTEN_ANSWER.saveFailed)).toBeInTheDocument();
    expect(submitMockComponent).not.toHaveBeenCalled();
  });

  it('hands in when the time is up even if the typed text can’t be saved, and says so', async () => {
    vi.mocked(saveMockComponentText).mockResolvedValue({ ok: false, error: 'network' });
    vi.mocked(submitMockComponent).mockResolvedValue({ ok: true, data: undefined });
    const user = setupUser();
    renderPaper({ ...WRITTEN, secondsLeft: 2 });

    await user.type(await screen.findByRole('textbox', { name: 'Write a story.' }), ' more');

    expect(await screen.findByText('text lost', {}, { timeout: 6000 })).toBeInTheDocument();
    expect(submitMockComponent).toHaveBeenCalled();
  });
});
