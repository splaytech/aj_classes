import { render, screen } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { MOCK_CLOSING, MOCK_COMPONENTS, MOCK_EXAM_EDIT, adminMockExamPath } from '@/constants';
import type { MockExamDraftView } from '@/services';

import AdminMockExamPage from './admin-mock-exam';

vi.mock('@/services', () => ({
  listMockExamCodes: vi.fn().mockResolvedValue({ ok: true, data: [] }),
}));

const EXAM: MockExamDraftView = {
  id: 'e1',
  title: 'Selective entry mock',
  instructions: '',
  status: 'draft',
  opensAt: '2090-01-06T06:00:00Z',
  closesAt: '2090-01-08T12:00:00Z',
  resultsAt: '2090-01-09T12:59:00Z',
  needsCode: true,
  tags: { subject: null, stream: null, yearLevels: [], anyYear: false },
  components: [
    {
      id: 'c1',
      title: 'Maths',
      instructions: '',
      timeLimitMinutes: 30,
      weight: 50,
      passMark: null,
      questionCount: 2,
    },
  ],
};

function renderExam(exam: MockExamDraftView) {
  const path = adminMockExamPath(exam.id);
  const Stub = createRoutesStub([
    { path, Component: AdminMockExamPage, loader: () => ({ ok: true, data: exam }) },
  ]);
  render(<Stub initialEntries={[path]} />);
}

const release = () => screen.getByRole('button', { name: MOCK_EXAM_EDIT.release });

describe('admin page of a mock test with components', () => {
  it('says why a draft can’t be released', async () => {
    renderExam(EXAM);

    expect(await screen.findByText(MOCK_EXAM_EDIT.blockers.weights(50))).toBeInTheDocument();
    expect(release()).toBeDisabled();
  });

  it('allows release once complete', async () => {
    renderExam({ ...EXAM, components: [{ ...EXAM.components[0]!, weight: 100 }] });

    expect(await screen.findByText('Maths')).toBeInTheDocument();
    expect(release()).toBeEnabled();
  });

  it('offers no component changes once released', async () => {
    renderExam({ ...EXAM, status: 'released' });

    expect(await screen.findByText('Maths')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: MOCK_COMPONENTS.add })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: MOCK_COMPONENTS.editFor('Maths') }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: MOCK_EXAM_EDIT.changeDates })).toBeEnabled();
  });

  it('marks a released test Closed once its closing time has passed', async () => {
    renderExam({ ...EXAM, status: 'released', closesAt: '2020-01-01T09:00:00Z' });

    expect(await screen.findByText(MOCK_CLOSING.closedChip)).toBeInTheDocument();
  });

  it('shows no Closed chip while a released test is still open', async () => {
    renderExam({ ...EXAM, status: 'released' });

    expect(await screen.findByText('Maths')).toBeInTheDocument();
    expect(screen.queryByText(MOCK_CLOSING.closedChip)).not.toBeInTheDocument();
  });
});
