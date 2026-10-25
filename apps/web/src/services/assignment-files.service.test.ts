import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addMyWorkFile,
  getFileDownloadUrl,
  removeMyUnfinishedUpload,
} from './assignment-files.service';

const fake = vi.hoisted(() => ({
  upload: vi.fn(),
  remove: vi.fn(),
  createSignedUrl: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock('./supabase.client', () => ({
  getSupabase: async () => ({
    rpc: fake.rpc,
    storage: {
      from: () => ({
        upload: fake.upload,
        remove: fake.remove,
        createSignedUrl: fake.createSignedUrl,
      }),
    },
  }),
}));

const pdf = {
  blob: new Blob(['%PDF'], { type: 'application/pdf' }),
  name: 'Working.pdf',
  type: 'application/pdf',
};
const storageError = (statusCode: string) => ({ name: 'StorageApiError', statusCode });

beforeEach(() => {
  for (const mock of Object.values(fake)) mock.mockReset();
  fake.upload.mockResolvedValue({ data: {}, error: null });
  fake.remove.mockResolvedValue({ data: [{}], error: null });
  fake.rpc.mockResolvedValue({ data: 'id', error: null });
});

describe('uploads', () => {
  it('upload with no caching (Security item 2, S6)', async () => {
    await addMyWorkFile('a1', 's1', pdf);
    expect(fake.upload).toHaveBeenCalledWith(
      expect.stringMatching(/^a1\/submissions\/s1\/[0-9a-f-]{36}\.pdf$/),
      pdf.blob,
      { contentType: 'application/pdf', upsert: false, cacheControl: '0' },
    );
  });

  it.each([
    ['413', 'fileTooLarge'],
    ['415', 'fileType'],
    ['403', 'fileNotAllowed'],
  ])('a refused upload ("%s") says %s', async (statusCode, expected) => {
    fake.upload.mockResolvedValue({ data: null, error: storageError(statusCode) });
    expect(await addMyWorkFile('a1', 's1', pdf)).toEqual({ ok: false, error: expected });
    expect(fake.rpc).not.toHaveBeenCalled();
  });

  it('a refused register removes the upload again and says why', async () => {
    fake.rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'too_many_files' } });
    expect(await addMyWorkFile('a1', 's1', pdf)).toEqual({ ok: false, error: 'tooManyFiles' });
    expect(fake.remove).toHaveBeenCalledTimes(1);
  });
});

describe('download links and removal never blame "already handed in" (review-5 finding 2)', () => {
  it.each([
    ['404', 'notFound'],
    ['403', 'notAllowed'],
    ['400', 'notAllowed'],
  ])('a refused download link ("%s") says %s', async (statusCode, expected) => {
    fake.createSignedUrl.mockResolvedValue({ data: null, error: storageError(statusCode) });
    expect(await getFileDownloadUrl('a1/attachments/f1.pdf', 'x.pdf', 'application/pdf')).toEqual({
      ok: false,
      error: expected,
    });
  });

  it.each([
    ['404', 'notFound'],
    ['403', 'notAllowed'],
  ])('a refused removal ("%s") says %s', async (statusCode, expected) => {
    fake.remove.mockResolvedValue({ data: null, error: storageError(statusCode) });
    const upload = { path: 'a1/submissions/s1/f.pdf', size: 1, createdAt: '' };
    expect(await removeMyUnfinishedUpload(upload)).toEqual({ ok: false, error: expected });
  });

  it('a removal the policies quietly refused says not allowed', async () => {
    fake.remove.mockResolvedValue({ data: [], error: null });
    const upload = { path: 'a1/submissions/s1/f.pdf', size: 1, createdAt: '' };
    expect(await removeMyUnfinishedUpload(upload)).toEqual({ ok: false, error: 'notAllowed' });
  });
});

describe('download name (Security item 2, S1)', () => {
  it('ends in the stored type’s extension, so an .exe holding a PDF downloads as .pdf', async () => {
    fake.createSignedUrl.mockResolvedValue({ data: { signedUrl: 'https://x' }, error: null });
    expect(
      await getFileDownloadUrl('a1/submissions/s1/f.pdf', 'answers.exe', 'application/pdf'),
    ).toEqual({
      ok: true,
      data: 'https://x',
    });
    expect(fake.createSignedUrl).toHaveBeenCalledWith('a1/submissions/s1/f.pdf', 60, {
      download: 'answers.pdf',
    });
  });
});
