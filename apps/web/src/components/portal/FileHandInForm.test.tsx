import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SOLVE_PAGE, WORK_FILES } from '@/constants';
import { addMyWorkFile, removeMyWorkFile } from '@/services';
import type { AssignmentFile, FamilyAssignmentView, Result } from '@/services';

import { FileHandInForm, OnlineWorkForm } from './FileHandInForm';

vi.mock('@/services', () => ({
  addMyWorkFile: vi.fn(),
  getFileDownloadUrl: vi.fn(),
  removeMyUnfinishedUpload: vi.fn(),
  removeMyWorkFile: vi.fn(),
  saveMyAnswer: vi.fn(),
  submitMyAssignment: vi.fn(),
}));

const file: AssignmentFile = {
  id: 'f1',
  path: 'a1/submissions/s1/f1.pdf',
  name: 'page1.pdf',
  size: 1000,
  mimeType: 'application/pdf',
  createdAt: '',
  studentId: 's1',
};

const view = {
  id: 'a1',
  studentId: 's1',
  files: [file],
  unfinishedUploads: [],
  questions: [],
} as unknown as FamilyAssignmentView;

describe('FileHandInForm', () => {
  it('holds back Hand in while a file is still uploading (review-5 finding 4)', async () => {
    let finish: (result: Result<AssignmentFile>) => void = () => {};
    vi.mocked(addMyWorkFile).mockImplementation(
      () => new Promise<Result<AssignmentFile>>((resolve) => (finish = resolve)),
    );
    render(<FileHandInForm view={view} onChanged={vi.fn()} onHandedIn={vi.fn()} />);
    const handIn = screen.getByRole('button', { name: SOLVE_PAGE.submit });
    expect(handIn).toBeEnabled();

    await userEvent.upload(
      screen.getByLabelText(WORK_FILES.add),
      new File(['%PDF'], 'page2.pdf', { type: 'application/pdf' }),
    );
    await screen.findByText(WORK_FILES.uploading);
    expect(handIn).toBeDisabled();

    finish({ ok: true, data: { ...file, id: 'f2', name: 'page2.pdf' } });
    await waitFor(() => expect(handIn).toBeEnabled());
  });

  it('holds back Hand in until a removal has finished (review-5 round 2, finding 4)', async () => {
    let finish: (result: Result) => void = () => {};
    vi.mocked(removeMyWorkFile).mockImplementation(
      () => new Promise<Result>((resolve) => (finish = resolve)),
    );
    const twoFiles = { ...view, files: [file, { ...file, id: 'f2', name: 'page2.pdf' }] };
    render(<FileHandInForm view={twoFiles} onChanged={vi.fn()} onHandedIn={vi.fn()} />);
    const handIn = screen.getByRole('button', { name: SOLVE_PAGE.submit });

    await userEvent.click(screen.getByRole('button', { name: 'Remove page1.pdf' }));
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: WORK_FILES.remove }),
    );
    await waitFor(() => expect(handIn).toBeDisabled());

    finish({ ok: true, data: undefined });
    await waitFor(() => expect(handIn).toBeEnabled());
  });

  it('needs at least one file', () => {
    render(
      <FileHandInForm view={{ ...view, files: [] }} onChanged={vi.fn()} onHandedIn={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: SOLVE_PAGE.submit })).toBeDisabled();
    expect(screen.getByText(WORK_FILES.needsOneFile)).toBeInTheDocument();
  });
});

describe('OnlineWorkForm', () => {
  it('holds back Hand in on online work while a file is uploading (review-5 round 2)', async () => {
    let finish: (result: Result<AssignmentFile>) => void = () => {};
    vi.mocked(addMyWorkFile).mockImplementation(
      () => new Promise<Result<AssignmentFile>>((resolve) => (finish = resolve)),
    );
    render(<OnlineWorkForm view={view} onChanged={vi.fn()} onHandedIn={vi.fn()} />);
    const handIn = screen.getByRole('button', { name: SOLVE_PAGE.submit });
    expect(handIn).toBeEnabled();

    await userEvent.upload(
      screen.getByLabelText(WORK_FILES.add),
      new File(['%PDF'], 'working.pdf', { type: 'application/pdf' }),
    );
    await screen.findByText(WORK_FILES.uploading);
    expect(handIn).toBeDisabled();

    finish({ ok: true, data: { ...file, id: 'f3', name: 'working.pdf' } });
    await waitFor(() => expect(handIn).toBeEnabled());
  });
});
