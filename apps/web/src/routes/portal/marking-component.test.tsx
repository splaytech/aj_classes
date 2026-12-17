import { render, screen } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { MOCK_MARKING, markingComponentPath } from '@/constants';
import { saveMockMark } from '@/services';
import type { MockMarkingSheet } from '@/services';
import { setupUser } from '@/test/user';

import MarkingComponentPage from './marking-component';

vi.mock('@/services', () => ({ getMockMarkingSheet: vi.fn(), saveMockMark: vi.fn() }));

const SHEET: MockMarkingSheet = {
  examId: 'e1',
  examTitle: 'Mock',
  componentId: 'c1',
  title: 'Writing',
  resultsAt: '2090-01-09T12:59:00Z',
  published: false,
  questions: [
    {
      id: 'q1',
      number: 2,
      prompt: 'Write a story.',
      marks: 10,
      wordLimit: 200,
      markingNotes: 'Look for structure.',
      passage: null,
    },
  ],
  answers: ['First story', 'Second story'].map((text, index) => ({
    attemptId: `a${index}`,
    questionId: 'q1',
    text,
    awardedMarks: null,
    comment: '',
    markedAt: null,
  })),
};

function renderSheet(sheet: MockMarkingSheet) {
  const path = markingComponentPath('c1');
  const Stub = createRoutesStub([
    { path, Component: MarkingComponentPage, loader: () => ({ ok: true, data: sheet }) },
  ]);
  render(<Stub initialEntries={[path]} />);
}

const marksBox = () => screen.getByLabelText(MOCK_MARKING.marksLabel(10));
const save = () => screen.getByRole('button', { name: MOCK_MARKING.save });

describe('marking a component', () => {
  it('shows one answer with its notes, saves the mark and moves to the next', async () => {
    vi.mocked(saveMockMark).mockResolvedValue({ ok: true, data: 'stamp' });
    const user = setupUser();
    renderSheet(SHEET);

    expect(await screen.findByText('First story')).toBeInTheDocument();
    expect(screen.getByText('Look for structure.')).toBeInTheDocument();
    expect(screen.queryByText('Second story')).not.toBeInTheDocument();

    await user.type(marksBox(), '7');
    await user.click(save());

    expect(saveMockMark).toHaveBeenCalledWith({
      attemptId: 'a0',
      questionId: 'q1',
      marks: 7,
      comment: '',
      seenMarkedAt: null,
    });
    expect(await screen.findByText('Second story')).toBeInTheDocument();
    expect(screen.getByText(MOCK_MARKING.left(1), { exact: false })).toBeInTheDocument();
    expect(marksBox()).toHaveValue(null);
  });

  it('refuses a mark above the question’s marks', async () => {
    vi.mocked(saveMockMark).mockClear();
    const user = setupUser();
    renderSheet(SHEET);

    await user.type(await screen.findByLabelText(MOCK_MARKING.marksLabel(10)), '11');
    await user.click(save());

    expect(screen.getByText(MOCK_MARKING.marksRange(10))).toBeInTheDocument();
    expect(saveMockMark).not.toHaveBeenCalled();
  });

  it('is read-only once results are published', async () => {
    renderSheet({ ...SHEET, published: true });

    expect(await screen.findByText(MOCK_MARKING.published)).toBeInTheDocument();
    expect(save()).toBeDisabled();
  });
});
