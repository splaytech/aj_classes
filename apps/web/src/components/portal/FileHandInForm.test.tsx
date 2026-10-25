import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SOLVE_PAGE, WORK_FILES } from '@/constants';
import { addMyWorkFile } from '@/services';
import type { AssignmentFile, FamilyAssignmentView, Result } from '@/services';

import { FileHandInForm } from './FileHandInForm';

vi.mock('@/services', () => ({
  addMyWorkFile: vi.fn(),
  getFileDownloadUrl: vi.fn(),
  removeMyUnfinishedUpload: vi.fn(),
  removeMyWorkFile: vi.fn(),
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

  it('needs at least one file', () => {
    render(
      <FileHandInForm view={{ ...view, files: [] }} onChanged={vi.fn()} onHandedIn={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: SOLVE_PAGE.submit })).toBeDisabled();
    expect(screen.getByText(WORK_FILES.needsOneFile)).toBeInTheDocument();
  });
});
