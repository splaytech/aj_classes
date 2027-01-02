// Homework files (build-queue item 2, ADR-0003): tutor attachments and students' hand-ins.

import { WORK_FILE_LIMITS } from './app.constants';

const MB = 1024 * 1024;

export const WORK_FILES = {
  attachmentsHeading: 'Attachments',
  myFilesHeading: 'Your files',
  theirFilesHeading: 'Files handed in',
  studentFilesHeading: 'Files handed in',
  noAttachments: 'No files attached',
  noAttachmentsStaff: 'No files attached. Add a worksheet or notes for your students.',
  noFilesHandedIn: 'No files handed in',
  noFilesYet: 'No files yet.',
  add: 'Add files',
  download: 'Download',
  downloadFile: (name: string) => `Download ${name}`,
  remove: 'Remove',
  removeFile: (name: string) => `Remove ${name}`,
  tryAgain: 'Try again',
  uploading: 'Uploading…',
  uploaded: 'Uploaded',
  preparing: 'Getting ready…',
  unfinished: 'Upload didn’t finish',
  unfinishedName: 'Unfinished upload',
  confirmRemoveTitle: 'Remove this file?',
  confirmRemoveText: (name: string) => `"${name}" will be removed. This can’t be undone.`,
  limitsHint: `PDF, Word (.docx) or photos. Up to ${WORK_FILE_LIMITS.maxFiles} files, ${WORK_FILE_LIMITS.maxTotalBytes / MB} MB in total.`,
  needsOneFile: 'Add at least one file before you hand it in.',
  confirmHandInText: (count: number) =>
    `You’re handing in ${count === 1 ? '1 file' : `${count} files`}. You can’t add or remove files after this.`,
  sizeKb: (kilobytes: number) => `${kilobytes} KB`,
  sizeMb: (megabytes: string) => `${megabytes} MB`,
  errors: {
    type: 'This type of file can’t be added. Use a PDF, a Word document (.docx) or a photo (JPEG, PNG or WebP).',
    tooMany: `You can add up to ${WORK_FILE_LIMITS.maxFiles} files.`,
    imageTooLarge: `This photo is still over ${WORK_FILE_LIMITS.maxImageBytes / MB} MB after shrinking. Try a smaller photo.`,
    empty: 'This file is empty. Check it opens, then add it again.',
    documentTooLarge: `This file is over ${WORK_FILE_LIMITS.maxDocumentBytes / MB} MB.`,
    totalTooLarge: `Files can add up to ${WORK_FILE_LIMITS.maxTotalBytes / MB} MB in total.`,
    photoUnreadable: 'We couldn’t read this photo. Try a JPEG or PNG.',
    unsafeName:
      'This file’s name has characters we can’t use (such as / or hidden formatting). Rename it, then add it again.',
    heicUnsupported:
      'iPhone HEIC photos aren’t supported in this browser. In iPhone Settings → Camera → Formats choose "Most Compatible", or send a screenshot.',
  },
} as const;
