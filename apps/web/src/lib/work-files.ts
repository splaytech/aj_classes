// Checks and prepares homework files in the browser before upload (item 2, AC-2.4, ADR-0003).
// The database refuses the same files if these checks are bypassed (private.check_work_file and
// the register RPCs); these exist so a person hears why before anything is uploaded.

import { WORK_FILE_LIMITS, WORK_FILES } from '@/constants';
import type { PreparedFile } from '@/services';

import { prepareWorkPhoto } from './photo';

/** How many files are already there, and their total size. */
export type FileTotals = { count: number; totalBytes: number };

type FileLike = { type: string; name: string };

const KB = 1024;
const MB = 1024 * 1024;

function isOneOf(value: string, list: readonly string[]): boolean {
  return list.includes(value);
}

/** The lower-case extension of a file name, or '' when it has none. */
function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot < 0 ? '' : name.slice(dot + 1).toLowerCase();
}

/**
 * The type to treat a picked file as: one we store, or a photo we can try to re-encode. Uses the
 * extension when the system gave no type (common for .docx). Null: not a file we take.
 */
export function workFileType(file: FileLike): string | null {
  const byExtension: Record<string, string> = WORK_FILE_LIMITS.typesByExtension;
  const type = file.type || byExtension[extensionOf(file.name)] || '';
  const accepted =
    isOneOf(type, WORK_FILE_LIMITS.storedTypes) ||
    isOneOf(type, WORK_FILE_LIMITS.compressibleTypes);
  return accepted ? type : null;
}

function isImage(type: string): boolean {
  return type.startsWith('image/');
}

/**
 * The problem with storing this file next to the ones already there, or '' when it can be added.
 * Checks the file as it will be stored (photos after shrinking).
 */
export function checkWorkFile(file: FileLike & { size: number }, existing: FileTotals): string {
  const type = workFileType(file);
  if (!type || !isOneOf(type, WORK_FILE_LIMITS.storedTypes)) return WORK_FILES.errors.type;
  if (existing.count >= WORK_FILE_LIMITS.maxFiles) return WORK_FILES.errors.tooMany;
  if (file.size === 0) return WORK_FILES.errors.empty;
  if (isImage(type) && file.size > WORK_FILE_LIMITS.maxImageBytes) {
    return WORK_FILES.errors.imageTooLarge;
  }
  if (!isImage(type) && file.size > WORK_FILE_LIMITS.maxDocumentBytes) {
    return WORK_FILES.errors.documentTooLarge;
  }
  if (existing.totalBytes + file.size > WORK_FILE_LIMITS.maxTotalBytes) {
    return WORK_FILES.errors.totalTooLarge;
  }
  return '';
}

/** True when a name has a character the database refuses (Security item 2, S1). */
export function hasUnsafeNameCharacter(name: string): boolean {
  return Array.from(name).some((character) => {
    const code = character.codePointAt(0) ?? 0;
    return WORK_FILE_LIMITS.unsafeNameRanges.some(([low, high]) => code >= low && code <= high);
  });
}

/** "Homework.HEIC" → "Homework.jpg": a re-encoded photo keeps its name with the new extension. */
function jpegName(name: string): string {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  return `${base}.${WORK_FILE_LIMITS.extensionsByType['image/jpeg']}`;
}

/** Keeps a long name within the database's limit, keeping its extension. */
function fitName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length <= WORK_FILE_LIMITS.fileNameMax) return trimmed;
  const dot = trimmed.lastIndexOf('.');
  const extension = dot > 0 ? trimmed.slice(dot) : '';
  return trimmed.slice(0, WORK_FILE_LIMITS.fileNameMax - extension.length) + extension;
}

export type PrepareOutcome = { ok: true; file: PreparedFile } | { ok: false; message: string };

/**
 * A picked file, ready to upload: photos shrunk and re-encoded as JPEG, documents as they are.
 * Refused with the message to show when it breaks a limit (AC-2.4).
 */
export async function prepareWorkFile(file: File, existing: FileTotals): Promise<PrepareOutcome> {
  const type = workFileType(file);
  if (!type) return { ok: false, message: WORK_FILES.errors.type };
  if (hasUnsafeNameCharacter(file.name))
    return { ok: false, message: WORK_FILES.errors.unsafeName };
  // Before shrinking: an empty photo would otherwise read as "couldn't read this photo".
  if (file.size === 0) return { ok: false, message: WORK_FILES.errors.empty };
  if (existing.count >= WORK_FILE_LIMITS.maxFiles) {
    return { ok: false, message: WORK_FILES.errors.tooMany };
  }

  let prepared: PreparedFile = { blob: file, name: fitName(file.name), type };
  if (isImage(type)) {
    const photo = await prepareWorkPhoto(file);
    if (!photo) {
      const message = isOneOf(type, WORK_FILE_LIMITS.heicTypes)
        ? WORK_FILES.errors.heicUnsupported
        : WORK_FILES.errors.photoUnreadable;
      return { ok: false, message };
    }
    prepared = { blob: photo, name: fitName(jpegName(file.name)), type: photo.type };
  }

  const message = checkWorkFile(
    { type: prepared.type, name: prepared.name, size: prepared.blob.size },
    existing,
  );
  return message ? { ok: false, message } : { ok: true, file: prepared };
}

/** "820 KB" or "3.4 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes < MB) return WORK_FILES.sizeKb(Math.max(1, Math.round(bytes / KB)));
  return WORK_FILES.sizeMb((bytes / MB).toFixed(1));
}

/**
 * The name a file downloads under: its own name with the extension of the type that was stored
 * (Security item 2, S1), so the extension always matches what's inside.
 */
export function downloadName(name: string, mimeType: string): string {
  // Only a real-looking extension is swapped (1–5 letters or digits after the last dot), so
  // "Chapter 3.2 notes" keeps its whole name and gains ".docx" (review-5 round 2, finding 5).
  const base = name.replace(/(?<=.)\.[A-Za-z0-9]{1,5}$/, '');
  const extension = fileExtension(mimeType);
  return extension ? `${base}.${extension}` : base;
}

/** The extension for a stored type, used in the storage path ('jpg', 'png', 'webp', 'pdf', 'docx'). */
export function fileExtension(type: string): string {
  const byType: Record<string, string> = WORK_FILE_LIMITS.extensionsByType;
  return byType[type] ?? '';
}
