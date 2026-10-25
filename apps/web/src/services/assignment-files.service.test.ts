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
  const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  it.each([
    ['essay.docx', DOCX],
    ['worksheet.pdf', 'application/pdf'],
  ])(
    'a typeless %s goes up carrying its prepared type, since storage-js ignores contentType (BUG-11)',
    async (name, type) => {
      const typeless = new File(['bytes'], name, { type: '' });
      expect(typeless.type).toBe('');
      await addMyWorkFile('a1', 's1', { blob: typeless, name, type });
      const body = fake.upload.mock.calls[0]?.[1] as Blob;
      expect(body.type).toBe(type);
      expect(body.size).toBe(typeless.size);
      expect(await body.text()).toBe('bytes');
    },
  );

  it('sends a blob that already has its type as it is', async () => {
    await addMyWorkFile('a1', 's1', pdf);
    expect(fake.upload.mock.calls[0]?.[1]).toBe(pdf.blob);
  });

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

const SIGNED =
  'http://127.0.0.1:55321/storage/v1/object/sign/assignment-files/a1/f.pdf?token=abc.def';

/** The `download` parameter as Storage will read it: decoded exactly once. */
function downloadParameter(url: string): string | null {
  return new URL(url).searchParams.get('download');
}

describe('download name (Security item 2, S1; BUG-10)', () => {
  beforeEach(() => {
    fake.createSignedUrl.mockResolvedValue({ data: { signedUrl: SIGNED }, error: null });
  });

  it('ends in the stored type’s extension, so an .exe holding a PDF downloads as .pdf', async () => {
    const link = await getFileDownloadUrl(
      'a1/submissions/s1/f.pdf',
      'answers.exe',
      'application/pdf',
    );
    expect(link.ok && downloadParameter(link.data)).toBe('answers.pdf');
    // storage-js's own `download` option encodes the name twice, so it isn't used (BUG-10).
    expect(fake.createSignedUrl).toHaveBeenCalledWith('a1/submissions/s1/f.pdf', 60);
  });

  it('keeps a non-ASCII name intact, encoded once (BUG-10)', async () => {
    const name = 'Aarav’s working – Q1 ✓.pdf';
    const link = await getFileDownloadUrl('a1/submissions/s1/f.pdf', name, 'application/pdf');
    expect(link.ok && link.data.startsWith(`${SIGNED}&download=`)).toBe(true);
    expect(link.ok && downloadParameter(link.data)).toBe(name);
    expect(link.ok && link.data).not.toContain('%25'); // no second encoding of a "%"
  });
});
