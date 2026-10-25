import { describe, expect, it } from 'vitest';

import { toFamilyAssignmentView } from './family-data';
import type { FamilyAssignmentJson } from './family-data';

const file = {
  id: 'f1',
  path: 'a1/attachments/f1.pdf',
  name: 'Worksheet.pdf',
  size: 1000,
  mimeType: 'application/pdf',
  createdAt: '2026-10-25T10:00:00Z',
};

const json: FamilyAssignmentJson = {
  id: 'a1',
  title: 'Worked solutions',
  className: 'Maths',
  subject: 'maths',
  dueOn: null,
  status: 'in_progress',
  submittedAt: null,
  returnedAt: null,
  isLate: false,
  totalMarks: 20,
  mark: '18.5',
  comment: '',
  instructions: '',
  questions: [],
  isFileHandin: true,
  studentId: 's1',
  attachments: [file],
  files: [{ ...file, id: 'f2', path: 'a1/submissions/s1/f2.jpg', name: 'page1.jpg' }],
  unfinishedUploads: [{ path: 'a1/submissions/s1/f3.jpg', size: 10, createdAt: '' }],
};

describe('toFamilyAssignmentView (item 2)', () => {
  it('marks attachments as the tutor’s and files as the student’s', () => {
    const view = toFamilyAssignmentView(json);
    expect(view.attachments.map((item) => item.studentId)).toEqual([null]);
    expect(view.files.map((item) => item.studentId)).toEqual(['s1']);
    expect(view.unfinishedUploads).toEqual(json.unfinishedUploads);
    expect(view.isFileHandin).toBe(true);
    expect(view.mark).toBe(18.5);
  });
});
