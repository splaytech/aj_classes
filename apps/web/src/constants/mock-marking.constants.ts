// Written questions of mock tests with components and marking them
// (docs/delivery/2026-12-16-mock-test-components): the limits and every word. The database
// enforces the same limits.

export const MOCK_WRITTEN_LIMITS = {
  wordLimitMin: 1,
  wordLimitMax: 3000,
  answerMax: 20000,
  notesMax: 4000,
  commentMax: 2000,
} as const;

/** While someone keeps typing, save at least this often. */
export const MOCK_WRITTEN_SAVE_MAX_WAIT_MS = 5000;

function words(count: number): string {
  return count === 1 ? '1 word' : `${count} words`;
}

export const MOCK_WRITTEN_EDITOR = {
  kindLegend: 'Answer type',
  kindChoice: 'Multiple choice',
  kindWritten: 'Written answer',
  wordLimitLabel: 'Word limit (optional)',
  wordLimitHint: 'Takers see a word count against it. Longer answers are still saved.',
  wordLimitRange: `Please enter a whole number from ${MOCK_WRITTEN_LIMITS.wordLimitMin} to ${MOCK_WRITTEN_LIMITS.wordLimitMax}.`,
  notesLabel: 'Marking notes (optional)',
  notesHint: 'Only teachers marking and admins see these.',
  explanationHint: 'Shown to takers with their mark once results are published.',
  chip: 'Written answer',
  wordLimit: (limit: number) => `Word limit: ${limit}`,
  notes: (text: string) => `Marking notes: ${text}`,
} as const;

export const MOCK_WRITTEN_ANSWER = {
  label: 'Your answer',
  count: (count: number) => words(count),
  countOfLimit: (count: number, limit: number) => `${count} of ${words(limit)}`,
  over: (count: number) => `${words(count)} over the limit`,
  saveFailed: 'Your written answer isn’t saved yet. Check your connection, then submit again.',
  marks: (awarded: number, outOf: number) => `${awarded} of ${outOf} marks`,
  comment: 'Teacher’s comment',
  beingMarked: 'Results are being marked.',
} as const;

export const MOCK_MARKING = {
  heading: 'Marking',
  intro: 'Written answers from mock tests. Names are hidden.',
  empty: 'Nothing to mark.',
  twoStep: 'Marking needs two-step sign-in.',
  twoStepLink: 'Set up two-step sign-in',
  separator: ' · ',
  toMark: (count: number) => (count === 0 ? 'All marked' : `${count} to mark`),
  marked: (count: number) => `${count} marked`,
  results: (when: string) => `Results date ${when}`,
  overdue: 'The results date has passed. Results publish once everything is marked.',
  lastOnes:
    'The results date has passed: once the last answer of this mock test is marked, results publish and marks can’t change.',
  open: 'Mark',
  openFor: (title: string) => `Mark ${title}`,
  back: '← All marking',
  noAnswers: 'No written answers have been handed in for this component yet.',
  published: 'Results are published, so these marks can’t change.',
  position: (at: number, total: number) => `Answer ${at} of ${total}`,
  left: (count: number) => (count === 0 ? 'All marked' : `${count} left to mark`),
  question: (number: number) => `Question ${number}`,
  wordCount: (count: number, limit: number | null) =>
    limit === null ? words(count) : `${words(count)} (limit ${limit})`,
  notesHeading: 'Marking notes',
  answerHeading: 'Answer',
  passage: (title: string) => `Reading text: ${title}`,
  marksLabel: (outOf: number) => `Marks (0 to ${outOf})`,
  marksRange: (outOf: number) => `Please enter a whole number from 0 to ${outOf}.`,
  commentLabel: 'Comment for the student (optional)',
  save: 'Save mark',
  saving: 'Saving…',
  saved: 'Mark saved.',
  previous: 'Previous',
  next: 'Next',
  adminWaiting: (count: number) =>
    `${count === 1 ? '1 written answer is' : `${count} written answers are`} not marked yet. Results can’t publish, and there is no ranking, until every one is marked.`,
  adminOverdue: 'The results date has passed: takers are being told results are being marked.',
  goToMarking: 'Go to marking',
  beingMarkedCell: 'Being marked',
} as const;
