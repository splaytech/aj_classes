import { render, screen, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  MOCK_CODE_ENTRY,
  MOCK_EXAM_RESULT,
  MOCK_EXAM_TAKE,
  mockComponentPath,
  mockExamPath,
} from '@/constants';
import { startMockComponent } from '@/services';
import type { MockExamView } from '@/services';
import { setupUser } from '@/test/user';

import MockExamPage from './mock-exam';

vi.mock('@/services', () => ({
  getMyMockExam: vi.fn(),
  redeemMockExamCode: vi.fn(),
  startMockComponent: vi.fn(),
}));

const EXAM: MockExamView = {
  id: 'e1',
  title: 'Selective entry mock',
  instructions: '',
  opensAt: '2027-01-08T06:00:00Z',
  closesAt: '2027-01-10T12:00:00Z',
  resultsAt: '2027-01-11T12:59:00Z',
  resultsReady: false,
  phase: 'open',
  secondsToClose: 86_400,
  receivedAt: Date.now(),
  locked: false,
  tags: { subject: null, stream: null, yearLevels: [], anyYear: false },
  components: [
    { id: 'c1', title: 'Maths', timeLimitMinutes: 30, questionCount: 2, status: 'not_started' },
    { id: 'c2', title: 'Writing', timeLimitMinutes: 40, questionCount: 1, status: 'not_started' },
  ],
};

function renderExam(exam: MockExamView, state?: { lostText: boolean }) {
  const path = mockExamPath('student', exam.id);
  const Stub = createRoutesStub([
    { path, Component: MockExamPage, loader: () => ({ ok: true, data: exam }) },
    { path: mockComponentPath('student', exam.id, ':componentId'), Component: () => 'paper' },
  ]);
  render(<Stub initialEntries={[{ pathname: path, state }]} />);
}

const start = (name: string) =>
  screen.queryByRole('button', { name: MOCK_EXAM_TAKE.startFor(name) });

beforeEach(() => vi.mocked(startMockComponent).mockReset());

describe('a mock test with components', () => {
  it('asks for the code and offers no Start while locked', async () => {
    renderExam({ ...EXAM, locked: true });

    expect(await screen.findByLabelText(MOCK_CODE_ENTRY.label)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Maths' })).toBeInTheDocument();
    expect(start('Maths')).not.toBeInTheDocument();
  });

  it('starts any component after a confirmation', async () => {
    vi.mocked(startMockComponent).mockResolvedValue({ ok: true, data: undefined });
    const user = setupUser();
    renderExam(EXAM);

    await user.click(await screen.findByRole('button', { name: 'Start Writing' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(MOCK_EXAM_TAKE.confirmStartText(40))).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: MOCK_EXAM_TAKE.confirmStart }));

    expect(startMockComponent).toHaveBeenCalledWith('c2');
    expect(await screen.findByText('paper')).toBeInTheDocument();
  });

  it('warns when closing would cut the component short', async () => {
    const user = setupUser();
    renderExam({ ...EXAM, secondsToClose: 600, receivedAt: Date.now() });

    await user.click(await screen.findByRole('button', { name: 'Start Maths' }));

    expect(screen.getByRole('dialog')).toHaveTextContent(/only about (9|10) minutes of the 30/);
  });

  it('says nothing about closing when there is no closing date', async () => {
    const user = setupUser();
    renderExam({ ...EXAM, closesAt: null, resultsAt: null, secondsToClose: null });

    expect(await screen.findByText(MOCK_EXAM_RESULT.dueWhenFinished)).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/clos/i);
    await user.click(screen.getByRole('button', { name: 'Start Maths' }));
    expect(screen.getByRole('dialog')).toHaveTextContent(MOCK_EXAM_TAKE.confirmStartText(30));
  });

  it('lets no other component start while one is in progress', async () => {
    const [maths, writing] = EXAM.components;
    renderExam({ ...EXAM, components: [{ ...maths!, status: 'in_progress' }, writing!] });

    expect(await screen.findByRole('link', { name: 'Resume Maths' })).toBeInTheDocument();
    expect(start('Writing')).toBeDisabled();
    expect(screen.getByText(MOCK_EXAM_TAKE.waiting('Maths'))).toBeInTheDocument();
  });

  it.each(['upcoming', 'closed'] as const)('offers nothing to start when %s', async (phase) => {
    renderExam({ ...EXAM, phase });

    expect(await screen.findByRole('heading', { name: 'Maths' })).toBeInTheDocument();
    expect(start('Maths')).not.toBeInTheDocument();
  });

  it('says so once every component is submitted', async () => {
    renderExam({
      ...EXAM,
      components: EXAM.components.map((item) => ({ ...item, status: 'submitted' as const })),
    });

    expect(await screen.findByText(MOCK_EXAM_TAKE.allDone)).toBeInTheDocument();
  });

  it('tells a student whose typed text came too late that part of it was not saved', async () => {
    renderExam(EXAM, { lostText: true });
    expect(await screen.findByText(MOCK_EXAM_TAKE.lostText)).toBeInTheDocument();
  });

  it('shows no such notice otherwise', async () => {
    renderExam(EXAM);
    await screen.findByRole('heading', { name: 'Maths' });
    expect(screen.queryByText(MOCK_EXAM_TAKE.lostText)).not.toBeInTheDocument();
  });
});
