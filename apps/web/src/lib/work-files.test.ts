import { beforeEach, describe, expect, it, vi } from 'vitest';

import { WORK_FILE_LIMITS, WORK_FILES } from '@/constants';

import {
  checkWorkFile,
  downloadName,
  fileExtension,
  formatFileSize,
  hasUnsafeNameCharacter,
  prepareWorkFile,
  workFileType,
} from './work-files';

const fake = vi.hoisted(() => ({ photo: null as Blob | null }));
vi.mock('./photo', () => ({ prepareWorkPhoto: async () => fake.photo }));

const MB = 1024 * 1024;
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const none = { count: 0, totalBytes: 0 };

function pickedFile(name: string, type: string, size: number): File {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

beforeEach(() => {
  fake.photo = null;
});

describe('workFileType', () => {
  it('takes PDF, Word (.docx) and photos', () => {
    expect(workFileType({ type: 'application/pdf', name: 'a.pdf' })).toBe('application/pdf');
    expect(workFileType({ type: DOCX, name: 'a.docx' })).toBe(DOCX);
    expect(workFileType({ type: 'image/png', name: 'a.png' })).toBe('image/png');
    expect(workFileType({ type: 'image/heic', name: 'a.heic' })).toBe('image/heic');
  });

  it('uses the extension when the system gives no type (common for .docx)', () => {
    expect(workFileType({ type: '', name: 'Essay.DOCX' })).toBe(DOCX);
    expect(workFileType({ type: '', name: 'scan.pdf' })).toBe('application/pdf');
  });

  it('refuses anything else', () => {
    expect(workFileType({ type: 'text/html', name: 'page.html' })).toBeNull();
    expect(workFileType({ type: 'application/msword', name: 'old.doc' })).toBeNull();
    expect(workFileType({ type: '', name: 'no-extension' })).toBeNull();
    expect(workFileType({ type: 'image/svg+xml', name: 'logo.svg' })).toBeNull();
  });
});

describe('checkWorkFile (AC-2.4)', () => {
  it('accepts a file within every limit', () => {
    expect(checkWorkFile({ type: 'application/pdf', name: 'a.pdf', size: 3 * MB }, none)).toBe('');
  });

  it('names each limit', () => {
    expect(checkWorkFile({ type: 'text/html', name: 'a.html', size: 1 }, none)).toBe(
      WORK_FILES.errors.type,
    );
    expect(
      checkWorkFile(
        { type: 'application/pdf', name: 'a.pdf', size: 1 },
        { count: 5, totalBytes: 5 },
      ),
    ).toBe(WORK_FILES.errors.tooMany);
    expect(checkWorkFile({ type: 'image/jpeg', name: 'a.jpg', size: 2 * MB + 1 }, none)).toBe(
      WORK_FILES.errors.imageTooLarge,
    );
    expect(checkWorkFile({ type: 'application/pdf', name: 'a.pdf', size: 10 * MB + 1 }, none)).toBe(
      WORK_FILES.errors.documentTooLarge,
    );
    expect(
      checkWorkFile(
        { type: 'application/pdf', name: 'a.pdf', size: MB + 1 },
        { count: 4, totalBytes: 19 * MB },
      ),
    ).toBe(WORK_FILES.errors.totalTooLarge);
  });

  it('allows exactly the limits', () => {
    expect(checkWorkFile({ type: 'image/jpeg', name: 'a.jpg', size: 2 * MB }, none)).toBe('');
    expect(checkWorkFile({ type: 'application/pdf', name: 'a.pdf', size: 10 * MB }, none)).toBe('');
    expect(
      checkWorkFile(
        { type: 'application/pdf', name: 'a.pdf', size: MB },
        { count: 4, totalBytes: 19 * MB },
      ),
    ).toBe('');
  });

  it('checks a photo as it will be stored: HEIC is never stored', () => {
    expect(checkWorkFile({ type: 'image/heic', name: 'a.heic', size: 1 }, none)).toBe(
      WORK_FILES.errors.type,
    );
  });
});

describe('prepareWorkFile', () => {
  it('passes a document through untouched', async () => {
    const file = pickedFile('Worksheet.pdf', 'application/pdf', 2 * MB);
    const outcome = await prepareWorkFile(file, none);
    expect(outcome).toEqual({
      ok: true,
      file: { blob: file, name: 'Worksheet.pdf', type: 'application/pdf' },
    });
  });

  it('gives a .docx with no type its Word type', async () => {
    const outcome = await prepareWorkFile(pickedFile('Essay.docx', '', MB), none);
    expect(outcome.ok && outcome.file.type).toBe(DOCX);
  });

  it('re-encodes a photo as JPEG and renames it', async () => {
    fake.photo = new Blob(['jpeg'], { type: 'image/jpeg' });
    const outcome = await prepareWorkFile(pickedFile('IMG_0001.PNG', 'image/png', 5 * MB), none);
    expect(outcome).toEqual({
      ok: true,
      file: { blob: fake.photo, name: 'IMG_0001.jpg', type: 'image/jpeg' },
    });
  });

  it('refuses a photo still over 2 MB after shrinking', async () => {
    fake.photo = new Blob([new Uint8Array(2 * MB + 1)], { type: 'image/jpeg' });
    const outcome = await prepareWorkFile(pickedFile('big.jpg', 'image/jpeg', 9 * MB), none);
    expect(outcome).toEqual({ ok: false, message: WORK_FILES.errors.imageTooLarge });
  });

  it('explains a HEIC photo this browser can’t read (AC-2.15)', async () => {
    const outcome = await prepareWorkFile(pickedFile('IMG_0002.HEIC', 'image/heic', 3 * MB), none);
    expect(outcome).toEqual({ ok: false, message: WORK_FILES.errors.heicUnsupported });
  });

  it('explains any other unreadable photo', async () => {
    const outcome = await prepareWorkFile(pickedFile('broken.jpg', 'image/jpeg', MB), none);
    expect(outcome).toEqual({ ok: false, message: WORK_FILES.errors.photoUnreadable });
  });

  it('refuses a wrong type, a 6th file, a big document and going over the total', async () => {
    expect(await prepareWorkFile(pickedFile('page.html', 'text/html', 10), none)).toEqual({
      ok: false,
      message: WORK_FILES.errors.type,
    });
    expect(
      await prepareWorkFile(pickedFile('a.pdf', 'application/pdf', 10), {
        count: 5,
        totalBytes: 50,
      }),
    ).toEqual({ ok: false, message: WORK_FILES.errors.tooMany });
    expect(await prepareWorkFile(pickedFile('a.pdf', 'application/pdf', 11 * MB), none)).toEqual({
      ok: false,
      message: WORK_FILES.errors.documentTooLarge,
    });
    expect(
      await prepareWorkFile(pickedFile('a.pdf', 'application/pdf', 6 * MB), {
        count: 3,
        totalBytes: 15 * MB,
      }),
    ).toEqual({ ok: false, message: WORK_FILES.errors.totalTooLarge });
  });

  it('shortens a very long name but keeps its extension', async () => {
    const longName = `${'a'.repeat(300)}.pdf`;
    const outcome = await prepareWorkFile(pickedFile(longName, 'application/pdf', 10), none);
    expect(outcome.ok && outcome.file.name.length).toBe(WORK_FILE_LIMITS.fileNameMax);
    expect(outcome.ok && outcome.file.name.endsWith('.pdf')).toBe(true);
  });
});

describe('formatFileSize', () => {
  it('shows KB under 1 MB and MB with one decimal above', () => {
    expect(formatFileSize(820 * 1024)).toBe('820 KB');
    expect(formatFileSize(200)).toBe('1 KB');
    expect(formatFileSize(3.4 * MB)).toBe('3.4 MB');
  });
});

describe('fileExtension', () => {
  it('gives the extension the storage path uses', () => {
    expect(fileExtension('image/jpeg')).toBe('jpg');
    expect(fileExtension(DOCX)).toBe('docx');
    expect(fileExtension('application/pdf')).toBe('pdf');
  });
});

describe('downloadName (Security item 2, S1)', () => {
  it('uses the stored type’s extension, whatever the name says', () => {
    expect(downloadName('answers.exe', 'application/pdf')).toBe('answers.pdf');
    expect(downloadName('photo.HEIC', 'image/jpeg')).toBe('photo.jpg');
    expect(downloadName('Worksheet.pdf', 'application/pdf')).toBe('Worksheet.pdf');
    expect(downloadName('no-extension', DOCX)).toBe('no-extension.docx');
    expect(downloadName('.hidden', 'application/pdf')).toBe('.hidden.pdf');
  });

  it('adds the extension, rather than cutting the name, when what follows the dot isn’t one', () => {
    expect(downloadName('Chapter 3.2 notes', DOCX)).toBe('Chapter 3.2 notes.docx');
    expect(downloadName('Chapter 3.2 notes.docx', DOCX)).toBe('Chapter 3.2 notes.docx');
    expect(downloadName('v1.0 final draft', 'application/pdf')).toBe('v1.0 final draft.pdf');
    expect(downloadName('scan.jpeg2000x', 'image/jpeg')).toBe('scan.jpeg2000x.jpg');
    expect(downloadName('report.2026', 'application/pdf')).toBe('report.pdf');
  });
});

describe('hasUnsafeNameCharacter (Security item 2, S1)', () => {
  it('finds control and bidi characters and slashes', () => {
    expect(hasUnsafeNameCharacter('answers\u202Efdp.exe')).toBe(true); // right-to-left override
    expect(hasUnsafeNameCharacter('work\u2066.pdf')).toBe(true);
    expect(hasUnsafeNameCharacter('line\u0085break.pdf')).toBe(true);
    expect(hasUnsafeNameCharacter('tab\there.pdf')).toBe(true);
    expect(hasUnsafeNameCharacter('a/b.pdf')).toBe(true);
    expect(hasUnsafeNameCharacter('C:\\b.pdf')).toBe(true);
  });

  it('leaves ordinary names alone, accents and other scripts included', () => {
    expect(hasUnsafeNameCharacter('Worksheet (v2) – final.pdf')).toBe(false);
    expect(hasUnsafeNameCharacter('Привет 数学.docx')).toBe(false);
  });

  it('refuses such a file before upload', async () => {
    const file = pickedFile('answers\u202Efdp.pdf', 'application/pdf', 10);
    expect(await prepareWorkFile(file, none)).toEqual({
      ok: false,
      message: WORK_FILES.errors.unsafeName,
    });
  });
});

describe('empty files (Tester R1-7)', () => {
  it('says the file is empty, not too large', async () => {
    expect(checkWorkFile({ type: 'application/pdf', name: 'a.pdf', size: 0 }, none)).toBe(
      WORK_FILES.errors.empty,
    );
    expect(await prepareWorkFile(pickedFile('blank.pdf', 'application/pdf', 0), none)).toEqual({
      ok: false,
      message: WORK_FILES.errors.empty,
    });
    expect(await prepareWorkFile(pickedFile('blank.jpg', 'image/jpeg', 0), none)).toEqual({
      ok: false,
      message: WORK_FILES.errors.empty,
    });
  });
});
