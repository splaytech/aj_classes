import { render, screen, waitFor, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  MOCK_CODE_ENTRY,
  MOCK_PASS_LABELS,
  MOCK_RESULT,
  MOCK_TAGS,
  MOCK_TAKE_PAGE,
  NOT_FOUND_PANEL,
  PORTAL_ERRORS,
  mockTestPath,
  mockTestsPath,
} from '@/constants';
import type { MockTakerArea } from '@/constants';
import { redeemMockCode, startMockTest, submitMockTest } from '@/services';
import type { MockTestView, Result } from '@/services';
import { setupUser } from '@/test/user';

import MockTestPage, * as mockTestRoute from './mock-test';

vi.mock('@/services', () => ({
  getMockCover: vi.fn(),
  getMockPassages: vi.fn().mockResolvedValue({ ok: true, data: [] }),
  redeemMockCode: vi.fn(),
  startMockTest: vi.fn(),
  saveMockAnswer: vi.fn(),
  submitMockTest: vi.fn(),
}));

const BASE: MockTestView = {
  id: 't1',
  title: 'Year 7 Maths',
  instructions: 'Read each question.',
  status: 'not_started',
  questionCount: 2,
  totalMarks: 2,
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
  questions: [],
};

const IN_PROGRESS: MockTestView = {
  ...BASE,
  status: 'in_progress',
  questions: [
    {
      id: 'q1',
      position: 1,
      prompt: 'First?',
      options: ['Yes', 'No'],
      marks: 1,
      // One answer saved: Submit needs at least one (L-6).
      selectedOption: 0,
    },
    {
      id: 'q2',
      position: 2,
      prompt: 'Second?',
      options: ['Red', 'Blue'],
      marks: 1,
      selectedOption: null,
    },
  ],
};

const SUBMITTED: MockTestView = {
  ...IN_PROGRESS,
  status: 'submitted',
  score: 1,
  total: 2,
  percentage: 50,
  questions: [
    {
      id: 'q1',
      position: 1,
      prompt: 'First?',
      options: ['Yes', 'No'],
      marks: 1,
      selectedOption: 0,
      correctOption: 0,
      explanation: 'Because.',
    },
    {
      id: 'q2',
      position: 2,
      prompt: 'Second?',
      options: ['Red', 'Blue'],
      marks: 1,
      selectedOption: null,
      correctOption: 1,
      explanation: '',
    },
  ],
};

/** The loader gives each reply in turn, then repeats the last (a reload after Start). */
function renderTest(replies: Result<MockTestView>[], area: MockTakerArea = 'student') {
  const loader = vi.fn(() => replies[Math.min(loader.mock.calls.length - 1, replies.length - 1)]);
  const Stub = createRoutesStub([
    { path: mockTestPath(area, ':testId'), Component: MockTestPage, loader },
  ]);
  render(<Stub initialEntries={[mockTestPath(area, 't1')]} />);
  return loader;
}

beforeEach(() => {
  vi.mocked(startMockTest).mockReset();
  vi.mocked(submitMockTest).mockReset();
});

describe('mock test page, not started', () => {
  it('shows the title, instructions, question count and Start', async () => {
    renderTest([{ ok: true, data: BASE }]);

    expect(await screen.findByRole('heading', { level: 1, name: BASE.title })).toBeVisible();
    expect(screen.getByText(BASE.instructions)).toBeInTheDocument();
    expect(screen.getByText(MOCK_TAKE_PAGE.questions(2))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: MOCK_TAKE_PAGE.start })).toBeEnabled();
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });

  it('shows the tags under the title (categories design §5.1)', async () => {
    renderTest([{ ok: true, data: BASE }]);
    await screen.findByRole('heading', { level: 1, name: BASE.title });
    expect(screen.getByText(MOCK_TAGS.line(MOCK_TAGS.streamLabel, 'NAPLAN'))).toBeInTheDocument();
    expect(
      screen.getByText(MOCK_TAGS.line(MOCK_TAGS.yearLevelLabel, 'Any year')),
    ).toBeInTheDocument();
  });

  it('starts, then reloads into the first question', async () => {
    vi.mocked(startMockTest).mockResolvedValue({ ok: true, data: undefined });
    const user = setupUser();
    const loader = renderTest([
      { ok: true, data: BASE },
      { ok: true, data: IN_PROGRESS },
    ]);

    await user.click(await screen.findByRole('button', { name: MOCK_TAKE_PAGE.start }));

    expect(await screen.findByRole('radiogroup', { name: 'First?' })).toBeVisible();
    expect(startMockTest).toHaveBeenCalledWith('t1');
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('moves focus to the first question heading after Start, not the page body (BUG-4)', async () => {
    vi.mocked(startMockTest).mockResolvedValue({ ok: true, data: undefined });
    const user = setupUser();
    renderTest([
      { ok: true, data: BASE },
      { ok: true, data: IN_PROGRESS },
    ]);

    await user.click(await screen.findByRole('button', { name: MOCK_TAKE_PAGE.start }));

    const heading = await screen.findByRole('heading', { name: MOCK_TAKE_PAGE.questionOf(1, 2) });
    await waitFor(() => expect(heading).toHaveFocus());
  });

  it('keeps focus in the full screen test when the page first opens in progress', async () => {
    renderTest([{ ok: true, data: IN_PROGRESS }]);

    await screen.findByRole('radiogroup', { name: 'First?' });
    // The test is its own full screen: focus stays inside it, not on a particular control.
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
  });

  it('moves focus to the result heading after a confirmed Submit (BUG-4)', async () => {
    vi.mocked(submitMockTest).mockResolvedValue({
      ok: true,
      data: { score: 1, total: 2, percentage: 50, passed: null },
    });
    const user = setupUser();
    renderTest([
      { ok: true, data: IN_PROGRESS },
      { ok: true, data: SUBMITTED },
    ]);

    await user.click(
      (await screen.findAllByRole('button', { name: MOCK_TAKE_PAGE.submit }))[0] as HTMLElement,
    );
    const dialog = await screen.findByRole('dialog', { name: MOCK_TAKE_PAGE.confirmSubmitTitle });
    await user.click(within(dialog).getByRole('button', { name: MOCK_TAKE_PAGE.submit }));

    const heading = await screen.findByRole('heading', { name: MOCK_RESULT.heading });
    await waitFor(() => expect(heading).toHaveFocus());
  });

  it('shows the reason when Start is refused', async () => {
    vi.mocked(startMockTest).mockResolvedValue({ ok: false, error: 'notFound' });
    const user = setupUser();
    renderTest([{ ok: true, data: BASE }]);

    await user.click(await screen.findByRole('button', { name: MOCK_TAKE_PAGE.start }));

    expect(await screen.findByText(PORTAL_ERRORS.notFound)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: MOCK_TAKE_PAGE.start })).toBeEnabled();
  });

  it.each<MockTakerArea>(['student', 'parent', 'user'])(
    'links back to the %s list',
    async (area) => {
      renderTest([{ ok: true, data: BASE }], area);
      const back = await screen.findByRole('link', { name: MOCK_TAKE_PAGE.back });
      expect(back).toHaveAttribute('href', mockTestsPath(area));
    },
  );
});

describe('mock test page, start page marks (AC 11, 12)', () => {
  it('shows the total marks and no pass mark line without one', async () => {
    renderTest([{ ok: true, data: BASE }]);
    expect(await screen.findByText('Total 2 marks')).toBeInTheDocument();
    expect(screen.queryByText(/Pass mark/)).toBeNull();
  });

  it('shows the pass mark when there is one', async () => {
    renderTest([{ ok: true, data: { ...BASE, passMark: 60 } }]);
    expect(await screen.findByText('Pass mark: 60%')).toBeInTheDocument();
  });

  it('shows no score or label before submit', async () => {
    renderTest([{ ok: true, data: { ...BASE, passMark: 60 } }]);
    await screen.findByText('Total 2 marks');
    expect(screen.queryByText(/of \d+ marks/)).toBeNull();
    expect(screen.queryByText(MOCK_PASS_LABELS.pass)).toBeNull();
    expect(screen.queryByText(MOCK_PASS_LABELS.notYet)).toBeNull();
  });
});

describe('mock test page, in progress and submitted', () => {
  it('shows the take form while in progress, with no answer key anywhere', async () => {
    renderTest([{ ok: true, data: IN_PROGRESS }]);

    expect(await screen.findByRole('radiogroup', { name: 'First?' })).toBeVisible();
    expect(screen.queryByText(MOCK_RESULT.correctAnswer)).not.toBeInTheDocument();
    expect(screen.queryByText(MOCK_RESULT.heading)).not.toBeInTheDocument();
  });

  it('shows the result once submitted, and a second look shows the same score', async () => {
    renderTest([{ ok: true, data: SUBMITTED }]);

    expect(await screen.findByText('1 of 2 marks (50%)')).toBeInTheDocument();
    expect(screen.getByText(MOCK_RESULT.line(MOCK_RESULT.explanation, 'Because.'))).toBeVisible();
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: MOCK_TAKE_PAGE.start })).not.toBeInTheDocument();
  });
});

describe('mock test page, problems', () => {
  it('shows the not-found panel for a draft or unknown test', async () => {
    renderTest([{ ok: false, error: 'notFound' }]);
    expect(await screen.findByText(NOT_FOUND_PANEL.heading)).toBeInTheDocument();
  });

  it('shows the plain error for any other failure', async () => {
    renderTest([{ ok: false, error: 'notAllowed' }]);
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(PORTAL_ERRORS.notAllowed),
    );
  });

  it('exports its own ErrorBoundary (AC 39)', () => {
    expect(mockTestRoute.ErrorBoundary).toBeTypeOf('function');
  });
});

describe('mock test page, needs a code (docs/delivery/2026-12-03-mock-test-codes)', () => {
  const LOCKED: MockTestView = { ...BASE, needsCode: true, locked: true };

  beforeEach(() => {
    vi.mocked(redeemMockCode).mockReset();
  });

  it('shows the instructions and the code form instead of Start', async () => {
    renderTest([{ ok: true, data: LOCKED }]);

    expect(await screen.findByText(BASE.instructions)).toBeInTheDocument();
    expect(screen.getByText(MOCK_CODE_ENTRY.lockedChip)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: MOCK_CODE_ENTRY.heading })).toBeVisible();
    expect(screen.getByRole('textbox', { name: MOCK_CODE_ENTRY.label })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: MOCK_TAKE_PAGE.start })).not.toBeInTheDocument();
  });

  it('unlocks with a code, then reloads to show Start', async () => {
    vi.mocked(redeemMockCode).mockResolvedValue({ ok: true, data: undefined });
    const user = setupUser();
    const loader = renderTest([
      { ok: true, data: LOCKED },
      { ok: true, data: { ...LOCKED, locked: false } },
    ]);

    await user.type(
      await screen.findByRole('textbox', { name: MOCK_CODE_ENTRY.label }),
      'abcd-2345',
    );
    await user.click(screen.getByRole('button', { name: MOCK_CODE_ENTRY.unlock }));

    expect(redeemMockCode).toHaveBeenCalledWith('t1', 'abcd-2345');
    expect(await screen.findByRole('button', { name: MOCK_TAKE_PAGE.start })).toBeEnabled();
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('says why a code was refused and keeps the form', async () => {
    vi.mocked(redeemMockCode).mockResolvedValue({ ok: false, error: 'mockCodeTaken' });
    const user = setupUser();
    renderTest([{ ok: true, data: LOCKED }]);

    await user.type(
      await screen.findByRole('textbox', { name: MOCK_CODE_ENTRY.label }),
      'USED2345',
    );
    await user.click(screen.getByRole('button', { name: MOCK_CODE_ENTRY.unlock }));

    expect(await screen.findByText(PORTAL_ERRORS.mockCodeTaken)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: MOCK_CODE_ENTRY.unlock })).toBeEnabled();
  });

  it('asks for a code before sending an empty one', async () => {
    const user = setupUser();
    renderTest([{ ok: true, data: LOCKED }]);

    await user.click(await screen.findByRole('button', { name: MOCK_CODE_ENTRY.unlock }));

    expect(await screen.findByText(MOCK_CODE_ENTRY.empty)).toBeInTheDocument();
    expect(redeemMockCode).not.toHaveBeenCalled();
  });
});
