import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PORTAL_ERRORS, WORK_FILE_LIMITS, WORK_FILES } from '@/constants';
import { getFileDownloadUrl } from '@/services';
import type { AssignmentFile, PreparedFile, Result } from '@/services';

import { FilesCard } from './FilesCard';

vi.mock('@/services', () => ({ getFileDownloadUrl: vi.fn() }));
vi.mock('@/lib/photo', () => ({ prepareWorkPhoto: async () => null }));

function storedFile(overrides: Partial<AssignmentFile> = {}): AssignmentFile {
  return {
    id: 'f1',
    path: 'a1/attachments/f1.pdf',
    name: 'Worksheet.pdf',
    size: 820 * 1024,
    mimeType: 'application/pdf',
    createdAt: '2026-10-25T10:00:00Z',
    studentId: null,
    ...overrides,
  };
}

function pdf(name = 'answers.pdf'): File {
  return new File(['%PDF'], name, { type: 'application/pdf' });
}

const added = (id: string): Result<AssignmentFile> => ({ ok: true, data: storedFile({ id }) });

// Picking files the `accept` list would hide, to prove the card's own checks (AC-2.4).
const user = () => userEvent.setup({ applyAccept: false });

beforeEach(() => {
  vi.mocked(getFileDownloadUrl).mockReset();
});

describe('FilesCard', () => {
  it('lists each file with its name, size and Download (AC-2.1)', () => {
    render(
      <FilesCard title="Attachments" files={[storedFile()]} emptyText="None" onChanged={vi.fn()} />,
    );
    expect(screen.getByText('Worksheet.pdf')).toBeInTheDocument();
    expect(screen.getByText('820 KB')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download Worksheet.pdf' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Remove/ })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(WORK_FILES.add)).not.toBeInTheDocument();
  });

  it('shows a file name with HTML in it as text (AC-2.12)', () => {
    const name = '<img src=x onerror=alert(1)>.pdf';
    const { container } = render(
      <FilesCard
        title="Files"
        files={[storedFile({ name })]}
        emptyText="None"
        onChanged={vi.fn()}
      />,
    );
    expect(screen.getByText(name)).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });

  it('shows the empty text when there are no files (AC-2.13)', () => {
    render(
      <FilesCard
        title="Attachments"
        files={[]}
        emptyText={WORK_FILES.noAttachments}
        onChanged={vi.fn()}
      />,
    );
    expect(screen.getByText(WORK_FILES.noAttachments)).toBeInTheDocument();
  });

  it('offers the camera and library on phones: the accept list and no capture (AC-2.15)', () => {
    render(
      <FilesCard title="Files" files={[]} emptyText="None" onAdd={vi.fn()} onChanged={vi.fn()} />,
    );
    const input = screen.getByLabelText(WORK_FILES.add);
    expect(input).toHaveAttribute('type', 'file');
    expect(input).toHaveAttribute('accept', WORK_FILE_LIMITS.acceptAttribute);
    expect(input).toHaveAttribute('multiple');
    expect(input).not.toHaveAttribute('capture');
    expect(screen.getByText(WORK_FILES.limitsHint)).toBeInTheDocument();
  });

  it('shows Uploading…, then Uploaded, and reloads the list (AC-2.3)', async () => {
    let finish: (result: Result<AssignmentFile>) => void = () => {};
    const onAdd = vi.fn(() => new Promise<Result<AssignmentFile>>((resolve) => (finish = resolve)));
    const onChanged = vi.fn();
    render(
      <FilesCard title="Files" files={[]} emptyText="None" onAdd={onAdd} onChanged={onChanged} />,
    );

    await user().upload(screen.getByLabelText(WORK_FILES.add), pdf());
    expect(await screen.findByText(WORK_FILES.uploading)).toBeInTheDocument();
    expect(onAdd).toHaveBeenCalledWith({
      blob: expect.any(File),
      name: 'answers.pdf',
      type: 'application/pdf',
    });

    finish(added('new-1'));
    expect(await screen.findByText(WORK_FILES.uploaded)).toBeInTheDocument();
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it('reports when it is busy uploading, and when it has finished', async () => {
    let finish: (result: Result<AssignmentFile>) => void = () => {};
    const onAdd = vi.fn(() => new Promise<Result<AssignmentFile>>((resolve) => (finish = resolve)));
    const onBusyChange = vi.fn();
    render(
      <FilesCard
        title="Files"
        files={[]}
        emptyText="None"
        onAdd={onAdd}
        onBusyChange={onBusyChange}
        onChanged={vi.fn()}
      />,
    );
    await user().upload(screen.getByLabelText(WORK_FILES.add), pdf());
    await screen.findByText(WORK_FILES.uploading);
    expect(onBusyChange).toHaveBeenLastCalledWith(true);
    finish(added('new-3'));
    await waitFor(() => expect(onBusyChange).toHaveBeenLastCalledWith(false));
  });

  it('uploads several picked files one at a time', async () => {
    const calls: string[] = [];
    const onAdd = vi.fn(async (file: PreparedFile) => {
      calls.push(`start ${file.name}`);
      await Promise.resolve();
      calls.push(`end ${file.name}`);
      return added(file.name);
    });
    render(
      <FilesCard title="Files" files={[]} emptyText="None" onAdd={onAdd} onChanged={vi.fn()} />,
    );

    await user().upload(screen.getByLabelText(WORK_FILES.add), [pdf('one.pdf'), pdf('two.pdf')]);
    await waitFor(() => expect(onAdd).toHaveBeenCalledTimes(2));
    expect(calls).toEqual(['start one.pdf', 'end one.pdf', 'start two.pdf', 'end two.pdf']);
  });

  it('shows a failed upload’s problem with Try again, which uploads it again (AC-2.3)', async () => {
    const onAdd = vi
      .fn<(file: PreparedFile) => Promise<Result<AssignmentFile>>>()
      .mockResolvedValueOnce({ ok: false, error: 'network' })
      .mockResolvedValueOnce(added('new-2'));
    render(
      <FilesCard title="Files" files={[]} emptyText="None" onAdd={onAdd} onChanged={vi.fn()} />,
    );

    await user().upload(screen.getByLabelText(WORK_FILES.add), pdf());
    expect(await screen.findByText(PORTAL_ERRORS.network)).toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: WORK_FILES.tryAgain }));
    expect(await screen.findByText(WORK_FILES.uploaded)).toBeInTheDocument();
    expect(onAdd).toHaveBeenCalledTimes(2);
  });

  it.each([
    [
      'a web page',
      new File(['<html>'], 'page.html', { type: 'text/html' }),
      WORK_FILES.errors.type,
    ],
    [
      'a document over 10 MB',
      new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'big.pdf', { type: 'application/pdf' }),
      WORK_FILES.errors.documentTooLarge,
    ],
    [
      'a HEIC photo this browser can’t read',
      new File(['heic'], 'IMG_0001.HEIC', { type: 'image/heic' }),
      WORK_FILES.errors.heicUnsupported,
    ],
  ])('refuses %s before uploading, naming the limit (AC-2.4)', async (_name, file, message) => {
    const onAdd = vi.fn();
    render(
      <FilesCard title="Files" files={[]} emptyText="None" onAdd={onAdd} onChanged={vi.fn()} />,
    );
    await user().upload(screen.getByLabelText(WORK_FILES.add), file);
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('refuses a 6th file, counting unfinished uploads (AC-2.4)', async () => {
    const onAdd = vi.fn();
    const files = ['1', '2', '3', '4'].map((id) => storedFile({ id, name: `${id}.pdf` }));
    render(
      <FilesCard
        title="Files"
        files={files}
        unfinished={[{ path: 'a1/submissions/s1/x.pdf', size: 10, createdAt: '' }]}
        emptyText="None"
        onAdd={onAdd}
        onChanged={vi.fn()}
      />,
    );
    await user().upload(screen.getByLabelText(WORK_FILES.add), pdf());
    expect(await screen.findByText(WORK_FILES.errors.tooMany)).toBeInTheDocument();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('asks before removing, then removes and reloads (AC-2.1)', async () => {
    const onRemove = vi.fn(async () => ({ ok: true as const, data: undefined }));
    const onChanged = vi.fn();
    render(
      <FilesCard
        title="Files"
        files={[storedFile()]}
        emptyText="None"
        onAdd={vi.fn()}
        onRemove={onRemove}
        onChanged={onChanged}
      />,
    );
    await user().click(screen.getByRole('button', { name: 'Remove Worksheet.pdf' }));
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(WORK_FILES.confirmRemoveText('Worksheet.pdf')),
    ).toBeInTheDocument();
    await user().click(within(dialog).getByRole('button', { name: WORK_FILES.remove }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(onRemove).toHaveBeenCalledWith(storedFile());
  });

  it('drops a file removed in the same visit it was uploaded, with no ghost row (BUG-12)', async () => {
    const onAdd = vi.fn(async () => added('new-9'));
    const onRemove = vi.fn(async () => ({ ok: true as const, data: undefined }));
    const props = { title: 'Files', emptyText: 'None', onAdd, onRemove, onChanged: vi.fn() };
    const uploadedFile = storedFile({ id: 'new-9', name: 'essay.docx' });
    const { rerender } = render(<FilesCard {...props} files={[]} />);

    await user().upload(screen.getByLabelText(WORK_FILES.add), pdf('essay.docx'));
    expect(await screen.findByText(WORK_FILES.uploaded)).toBeInTheDocument();
    rerender(<FilesCard {...props} files={[uploadedFile]} />); // the page reloads the list

    await user().click(screen.getByRole('button', { name: 'Remove essay.docx' }));
    await user().click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: WORK_FILES.remove }),
    );
    await waitFor(() => expect(onRemove).toHaveBeenCalledWith(uploadedFile));
    rerender(<FilesCard {...props} files={[]} />); // reloaded again, without it

    expect(screen.queryByText('essay.docx')).not.toBeInTheDocument();
    expect(screen.queryByText(WORK_FILES.uploaded)).not.toBeInTheDocument();
    expect(screen.getByText('None')).toBeInTheDocument();
  });

  it('lists an unfinished upload with Remove', async () => {
    const onRemoveUnfinished = vi.fn(async () => ({ ok: true as const, data: undefined }));
    const upload = { path: 'a1/submissions/s1/x.pdf', size: 2048, createdAt: '' };
    render(
      <FilesCard
        title="Files"
        files={[]}
        unfinished={[upload]}
        emptyText="None"
        onRemoveUnfinished={onRemoveUnfinished}
        onChanged={vi.fn()}
      />,
    );
    expect(screen.getByText(WORK_FILES.unfinished)).toBeInTheDocument();
    await user().click(screen.getByRole('button', { name: `Remove ${WORK_FILES.unfinishedName}` }));
    await user().click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: WORK_FILES.remove }),
    );
    await waitFor(() => expect(onRemoveUnfinished).toHaveBeenCalledWith(upload));
  });

  it('downloads through a short-lived link without showing it', async () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    vi.mocked(getFileDownloadUrl).mockResolvedValue({ ok: true, data: 'https://signed.example/x' });
    render(<FilesCard title="Files" files={[storedFile()]} emptyText="None" onChanged={vi.fn()} />);

    await user().click(screen.getByRole('button', { name: 'Download Worksheet.pdf' }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith('https://signed.example/x'));
    expect(getFileDownloadUrl).toHaveBeenCalledWith(
      'a1/attachments/f1.pdf',
      'Worksheet.pdf',
      'application/pdf',
    );
    expect(screen.queryByText('https://signed.example/x')).not.toBeInTheDocument();
  });
});
