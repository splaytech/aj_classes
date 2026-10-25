// Homework files (build-queue item 2, ADR-0003; 03-design §2.6): tutor attachments and students'
// hand-ins in the private `assignment-files` bucket.
//
// Adding a file is two steps: upload the bytes, then register them, and the database checks the
// type, size and count again. If the register fails, the upload is removed again (best effort);
// anything left behind shows to the student as an unfinished upload they can remove. Removing is
// the other way round: the row goes first (the database refuses to delete a registered object),
// then the object. Paths are built here only.

import { downloadName, fileExtension } from '@/lib/work-files';
import { WORK_FILE_LIMITS } from '@/constants';

import { toErrorKey } from './auth-errors';
import { attempt, fail, succeed } from './result';
import { getSupabase } from './supabase.client';
import type { AssignmentFile, ErrorKey, PreparedFile, Result, UnfinishedUpload } from './types';

const BUCKET = 'assignment-files';

const FILE_COLUMNS = 'id, student_id, storage_path, file_name, byte_size, mime_type, created_at';

type FileRow = {
  id: string;
  student_id: string | null;
  storage_path: string;
  file_name: string;
  byte_size: number;
  mime_type: string;
  created_at: string;
};

function toAssignmentFile(row: FileRow): AssignmentFile {
  return {
    id: row.id,
    path: row.storage_path,
    name: row.file_name,
    size: Number(row.byte_size),
    mimeType: row.mime_type,
    createdAt: row.created_at,
    studentId: row.student_id,
  };
}

function storageStatusCode(error: unknown): string | undefined {
  return (error as { statusCode?: string } | null)?.statusCode;
}

/**
 * A refused upload. Storage answers with HTTP 400 and the real reason in the body's statusCode
 * (review-3 finding 8): "413" too large, "415" wrong type, "403" not allowed by the policies.
 */
function uploadErrorKey(error: unknown): ErrorKey {
  const statusCode = storageStatusCode(error);
  if (statusCode === '413') return 'fileTooLarge';
  if (statusCode === '415') return 'fileType';
  if (statusCode) return 'fileNotAllowed';
  return toErrorKey(error); // no answer at all: usually the connection
}

/** A refused download link or removal: the file is gone ("404"), or the person may not. */
function fileAccessErrorKey(error: unknown): ErrorKey {
  const statusCode = storageStatusCode(error);
  if (statusCode === '404') return 'notFound';
  if (statusCode) return 'notAllowed';
  return toErrorKey(error);
}

/**
 * The bytes to upload, carrying the type they'll be stored as. storage-js sends a Blob as
 * multipart form data and ignores `contentType`, so a .docx or .pdf the system gave no type
 * would reach Storage typeless and be refused (BUG-11).
 */
function typedBody(file: PreparedFile): Blob {
  return file.blob.type === file.type ? file.blob : new Blob([file.blob], { type: file.type });
}

function newFilePath(folder: string, type: string): { fileId: string; path: string } {
  const fileId = crypto.randomUUID();
  return { fileId, path: `${folder}/${fileId}.${fileExtension(type)}` };
}

type RegisterRpc = 'staff_register_attachment' | 'student_register_file';

/** Uploads the bytes, then registers them; undoes the upload if the register is refused. */
async function uploadAndRegister(
  assignmentId: string,
  folder: string,
  studentId: string | null,
  file: PreparedFile,
  register: RegisterRpc,
): Promise<Result<AssignmentFile>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { fileId, path } = newFilePath(folder, file.type);

    const uploaded = await supabase.storage
      .from(BUCKET)
      // No caching: a student's photo shouldn't stay in a shared computer's browser cache
      // after a download (Security item 2, S6). Storage would default to an hour.
      .upload(path, typedBody(file), {
        contentType: file.type,
        upsert: false,
        cacheControl: '0',
      });
    if (uploaded.error) return fail(uploadErrorKey(uploaded.error));

    const registered = await supabase.rpc(register, {
      target_assignment: assignmentId,
      object_path: path,
      display_name: file.name,
    });
    if (registered.error) {
      await supabase.storage.from(BUCKET).remove([path]);
      return fail(toErrorKey(registered.error));
    }

    return succeed({
      id: fileId,
      path,
      name: file.name.trim(),
      size: file.blob.size,
      mimeType: file.type,
      createdAt: new Date().toISOString(),
      studentId,
    });
  });
}

/** Removes an object whose row is already gone. A failure isn't the person's problem: the file
 * is no longer listed, and for a student it shows as an unfinished upload they can remove. */
async function removeObjectQuietly(path: string): Promise<void> {
  const supabase = await getSupabase();
  await supabase.storage.from(BUCKET).remove([path]);
}

/** Staff: attach a file to an assignment (AC-2.1). */
export async function addAttachment(
  assignmentId: string,
  file: PreparedFile,
): Promise<Result<AssignmentFile>> {
  return uploadAndRegister(
    assignmentId,
    `${assignmentId}/attachments`,
    null,
    file,
    'staff_register_attachment',
  );
}

/** Staff: remove an attachment (AC-2.1). */
export async function removeAttachment(file: AssignmentFile): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('staff_remove_attachment', { target_file: file.id });
    if (error) return fail(toErrorKey(error));
    await removeObjectQuietly(data);
    return succeed();
  });
}

/** Student: add a file to their own work; the first one starts it (AC-2.3). */
export async function addMyWorkFile(
  assignmentId: string,
  studentId: string,
  file: PreparedFile,
): Promise<Result<AssignmentFile>> {
  return uploadAndRegister(
    assignmentId,
    `${assignmentId}/submissions/${studentId}`,
    studentId,
    file,
    'student_register_file',
  );
}

/** Student: remove one of their files before handing in (AC-2.3). */
export async function removeMyWorkFile(file: AssignmentFile): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('student_remove_file', { target_file: file.id });
    if (error) return fail(toErrorKey(error));
    await removeObjectQuietly(data);
    return succeed();
  });
}

/** Student: remove an upload that never got registered, so it stops using a slot. */
export async function removeMyUnfinishedUpload(upload: UnfinishedUpload): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.storage.from(BUCKET).remove([upload.path]);
    if (error) return fail(fileAccessErrorKey(error));
    // Storage reports a delete the policies refused as "nothing removed", not as an error.
    return data.length > 0 ? succeed() : fail('notAllowed');
  });
}

/**
 * A short-lived link that downloads the file (AC-2.11, AC-2.12), never shown as a page on our
 * site. The name ends in the extension of the type that was stored, whatever it was uploaded as,
 * so "answers.exe" holding a PDF downloads as "answers.pdf" (Security item 2, S1).
 */
export async function getFileDownloadUrl(
  path: string,
  fileName: string,
  mimeType: string,
): Promise<Result<string>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, WORK_FILE_LIMITS.downloadLinkSeconds);
    if (error) return fail(fileAccessErrorKey(error));
    // The name is added here, encoded once: storage-js 2.117.2's own `download` option encodes
    // it twice, so "Aarav’s…" downloaded as "Aarav%E2%80%99s…" (BUG-10).
    const name = encodeURIComponent(downloadName(fileName, mimeType));
    return succeed(`${data.signedUrl}&download=${name}`);
  });
}

/** Staff: every file on an assignment they may see. Students' files appear once handed in. */
export async function listAssignmentFiles(assignmentId: string): Promise<Result<AssignmentFile[]>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('assignment_files')
      .select(FILE_COLUMNS)
      .eq('assignment_id', assignmentId)
      .order('created_at');
    if (error) return fail(toErrorKey(error));
    return succeed((data as FileRow[]).map(toAssignmentFile));
  });
}
