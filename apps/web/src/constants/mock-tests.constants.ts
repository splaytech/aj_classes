// Mock tests (docs/delivery/2026-11-17-mock-tests): every limit, label and word on the admin and
// taker pages. The database enforces the same limits. The feature is called "mock test" everywhere,
// and nothing here talks about price (AC 9, AC 41).

import {
  QUESTION_BUILDER,
  QUESTION_LIMITS,
  QUESTION_VALIDATION,
  QUESTION_DIALOG,
} from './online-assignments.constants';
import { CLASS_DIALOG } from './portal.constants';
import { PROGRAMMES, PROGRAMME_SLUGS } from './programmes.constants';
import { SUBJECTS } from './subjects.constants';

/**
 * Prompt, option and explanation limits are the assignment ones (QUESTION_LIMITS), so the two
 * features cannot drift apart. Only the limits of the test itself are new.
 */
export const MOCK_TEST_LIMITS = {
  titleMin: 2,
  titleMax: 150,
  instructionsMax: 4000,
  questionsMax: 100,
  // Pass mark, a whole percentage. The migration checks the same 1 to 100 (scoring parity test).
  passMarkMin: 1,
  passMarkMax: 100,
  // Optional time limit. The migration checks the same 1 to 240.
  timeLimitMin: 1,
  timeLimitMax: 240,
  // Codes made in one go. The migration checks the same 1 to 200.
  codesPerGoMin: 1,
  codesPerGoMax: 200,
} as const;

// The optional figure of a question. The bytes cap and types match the mock-figures bucket (migration
// 20261206100000).
export const MOCK_FIGURE_LIMITS = {
  acceptedTypes: ['image/png', 'image/jpeg', 'image/webp'],
  maxInputBytes: 15 * 1024 * 1024, // bigger files are refused before resizing
  maxStoredBytes: 2 * 1024 * 1024,
  maxDimension: 2000, // pixels, long edge
  outputQuality: 0.9,
  fallbackType: 'image/jpeg', // when the original type is still too big or can't be written
  urlSeconds: 6 * 60 * 60, // long enough for a sitting; a reload gets a fresh link
} as const;

export const MOCK_FIGURE_BUCKET = 'mock-figures';

export const MOCK_FIGURE = {
  label: 'Figure (optional)',
  hint: 'A graph or diagram, as PNG, JPEG or WebP.',
  add: 'Add figure',
  change: 'Change figure',
  remove: 'Remove figure',
  alt: (question: number) => `Figure for question ${question}`,
  previewAlt: 'Preview of the figure',
  loadFailed: 'The figure couldn’t be loaded. Reload the page to try again.',
  wrongType: 'Please choose a PNG, JPEG or WebP image.',
  tooLarge: 'That file is too large. Please choose one under 15 MB.',
  unreadable: 'That image couldn’t be used. Please try another one.',
} as const;

export const MOCK_TEST_STATUSES = ['draft', 'released'] as const;

// --- Tags: subject, stream, year level (docs/delivery/2026-11-18-mock-test-closing ACs 10 to 12).
// The database holds a copy of the subject and stream keys (private.mock_test_options);
// mock-test-options.parity.test.ts keeps the two equal.

/** Subjects a mock test can't have: not a multiple-choice test (AC 10). */
export const MOCK_TEST_EXCLUDED_SUBJECT_KEYS: readonly string[] = ['interview-preparation'];

export const MOCK_TEST_SUBJECTS = SUBJECTS.filter(
  (subject) => !MOCK_TEST_EXCLUDED_SUBJECT_KEYS.includes(subject.key),
);

/** The streams, in the order of AC 11. Interviews, VCE Subject Selection and UCAT/GAMSAT are not offered. */
export const MOCK_TEST_STREAM_SLUGS = [
  PROGRAMME_SLUGS.vce,
  PROGRAMME_SLUGS.naplan,
  PROGRAMME_SLUGS.selectiveEntry,
  PROGRAMME_SLUGS.sealAndScholarships,
  PROGRAMME_SLUGS.icas,
  PROGRAMME_SLUGS.mathsScienceEnglish,
] as const;

// Looked up in PROGRAMMES.items, not with findProgramme: that one skips VCE (it has its own page),
// and AC 11 labels the VCE stream "VCE Tutoring".
export const MOCK_TEST_STREAMS = MOCK_TEST_STREAM_SLUGS.map((slug) => ({
  key: slug,
  label: PROGRAMMES.items.find((programme) => programme.slug === slug)?.menuLabel ?? slug,
}));

/** The value of the Any year item in the year select. Never stored: any_year is its own column. */
export const MOCK_TAG_ANY = 'any';

export const MOCK_TAGS = {
  subjectLabel: CLASS_DIALOG.labels.subject, // AC 19: the class dialog's labels
  yearLevelLabel: CLASS_DIALOG.labels.yearLevel,
  streamLabel: 'Stream',
  notSet: 'Not set',
  noLongerOffered: (label: string) => `${label} (no longer offered)`,
  yearHint: 'Choose one or more years, or Any year.',
  line: (label: string, text: string) => `${label}: ${text}`,
  tagsHeading: 'Tags',
  editTags: 'Edit tags',
  editTagsTitle: 'Edit tags',
  tagsSaved: 'Tags saved.',
  fieldNames: { subject: 'subject', stream: 'stream', yearLevels: 'year level' },
  listSeparator: ', ',
  listAnd: ' and ',
  releaseNeedsTags: (names: string) => `Set the ${names} to release this mock test.`,
  releaseTagsText: 'Takers filter mock tests by these, so set them before releasing.',
} as const;

export const MOCK_TEST_FILTERS = {
  groupLabel: 'Filter mock tests',
  all: 'All',
  noMatch: 'No mock tests match these filters.',
  clear: 'Clear filters',
} as const;

export const MOCK_TEST_STATUS_LABELS = {
  draft: 'Draft',
  released: 'Released',
} as const satisfies Record<(typeof MOCK_TEST_STATUSES)[number], string>;

export const MOCK_TAKE_STATUSES = ['not_started', 'in_progress', 'submitted'] as const;

export const MOCK_TAKE_STATUS_LABELS = {
  not_started: 'Not started',
  in_progress: 'In progress',
  submitted: 'Submitted',
} as const satisfies Record<(typeof MOCK_TAKE_STATUSES)[number], string>;

function questionCountText(count: number): string {
  return count === 1 ? '1 question' : `${count} questions`;
}

// Scoring (docs/delivery/2026-11-18-mock-test-scoring): marks per question, an optional pass mark,
// and the words for a result. The database works out the percentage and Pass; the web only prints them.
export const MOCK_SCORING = {
  marksLabel: QUESTION_DIALOG.marksLabel,
  marks: QUESTION_BUILDER.marks,
  totalMarks: QUESTION_BUILDER.total,
  // Singular on a total of 1, like QUESTION_BUILDER.marks (ruling L-12): "1 of 1 mark", "3 of 5 marks".
  outOf: (earned: number, total: number) =>
    total === 1 ? `${earned} of 1 mark` : `${earned} of ${total} marks`,
  passMarkLabel: 'Pass mark (%, optional)',
  passMarkHint:
    'A whole number from 1 to 100. Leave it empty for no pass mark. It can’t be changed after release.',
  passMarkLine: (percent: number) => `Pass mark: ${percent}%`,
  noPassMark: 'No pass mark',
  scoringHeading: 'Scoring',
} as const;

/** Neutral words, no grade (AC 16). */
export const MOCK_PASS_LABELS = { pass: 'Pass', notYet: 'Not yet' } as const;

export const MOCK_TESTS_ADMIN_PAGE = {
  heading: 'Mock tests',
  intro:
    'Write mock tests here. Students, parents and signed-up users can take them once released.',
  newButton: 'New mock test',
  empty: 'No mock tests yet.',
  tableLabel: 'Mock tests',
  columns: {
    title: 'Title',
    status: 'Status',
    questions: 'Questions',
    submitted: 'Submitted',
    createdBy: 'Created by',
    changed: 'Last changed',
    tags: 'Tags',
  },
} as const;

export const MOCK_TEST_DIALOG = {
  newHeading: 'New mock test',
  editHeading: 'Edit mock test',
  titleLabel: 'Title',
  instructionsLabel: 'Instructions (optional)',
  instructionsHint: 'Shown before the mock test starts. Plain text. Line breaks are kept.',
  create: 'Create mock test',
  creating: 'Creating…',
  save: 'Save',
  saving: 'Saving…',
  needsCodeLabel: 'Needs a code',
  needsCodeHint:
    'People need a code you give them to start this test. One code works once, for one person. You can change this until you release the test.',
} as const;

export const MOCK_QUESTION_DIALOG = {
  newHeading: 'New question',
  editHeading: 'Edit question',
  promptLabel: QUESTION_DIALOG.promptLabel,
  promptHint: QUESTION_DIALOG.promptHint,
  optionsLegend: QUESTION_DIALOG.optionsLegend,
  optionLabel: QUESTION_DIALOG.optionLabel,
  correctLabel: QUESTION_DIALOG.correctLabel,
  addOption: QUESTION_DIALOG.addOption,
  removeOption: QUESTION_DIALOG.removeOption,
  explanationLabel: 'Explanation (optional)',
  explanationHint:
    'Shown with the correct answer after submitting, or after the closing date if the test has one.',
  save: QUESTION_DIALOG.save,
  saving: QUESTION_DIALOG.saving,
} as const;

export const MOCK_QUESTION_LIST = {
  heading: 'Questions',
  count: (count: number) => `${count} of ${MOCK_TEST_LIMITS.questionsMax} questions`,
  empty: 'No questions yet.',
  add: 'Add question',
  edit: 'Edit',
  delete: 'Delete',
  number: (position: number) => `Question ${position}`,
  correct: 'Correct answer',
  explanation: (text: string) => `Explanation: ${text}`,
  moveUp: (position: number) => `Move question ${position} up`,
  moveDown: (position: number) => `Move question ${position} down`,
  confirmDeleteTitle: 'Delete this question?',
  confirmDeleteText: (position: number) => `Question ${position} will be removed.`,
  limitReached: `You’ve reached the limit of ${MOCK_TEST_LIMITS.questionsMax} questions.`,
  lockedNote: 'This mock test is released, so its questions can’t change.',
} as const;

export const MOCK_TEST_EDIT_PAGE = {
  back: '← All mock tests',
  detailsHeading: 'Details',
  instructionsHeading: 'Instructions',
  noInstructions: 'No instructions.',
  editDetails: 'Edit details',
  detailsSaved: 'Details saved.',
  draftNote: 'Draft: only admins can see this mock test. Release it when it is ready.',
  releasedNote:
    'Released: students, parents and signed-up users can take it. It can only go back to draft until someone submits it.',
  // Ruling S-1, in line with MOCK_CLOSING (TSR BUG-3).
  closedNote:
    'Closed: people who haven’t submitted it can’t see or take it. People who submitted it still see their result. Open it again with Set closing date.',
  release: 'Release',
  releasing: 'Releasing…',
  releaseNeedsQuestions: 'Add at least one question to release this mock test.',
  confirmReleaseTitle: 'Release this mock test?',
  confirmReleaseText:
    'Students, parents and signed-up users will be able to see it. If it needs a code, each person needs one of its codes to start it. Questions and details can’t be changed after this.',
  released: 'Released. People can take it now.',
  takeBack: 'Take back to draft',
  takingBack: 'Taking back…',
  confirmTakeBackTitle: 'Take this mock test back to draft?',
  confirmTakeBackText:
    'People won’t see it until you release it again. Anyone part-way through loses their answers. This only works while nobody has submitted it.',
  takenBack: 'Back to draft.',
  deleteDraft: 'Delete draft',
  confirmDeleteTitle: 'Delete this draft?',
  confirmDeleteText: (title: string) => `“${title}” and its questions will be removed.`,
} as const;

// Closing date and Close now (docs/delivery/2026-11-18-mock-test-closing). Closed means hidden from
// takers who haven't submitted; people who submitted still see it and their result (ruling S-1).
// Times show in the viewer's local time.
export const MOCK_CLOSING = {
  fieldLabel: 'Closes (optional)',
  fieldHint:
    'With a date, people see the correct answers only after it. Leave empty and it never closes, and answers show on submit. Times are in your local time.',
  clear: 'Clear closing date',
  closes: (when: string) => `Closes ${when}`,
  closed: (when: string) => `Closed ${when}`,
  closedChip: 'Closed',
  setClosing: 'Set closing date',
  setClosingTitle: 'Set closing date',
  // Ruling S-1: people who submitted keep their result; everyone else loses access (Test Manager F-1).
  setClosingText:
    'From this time, people who haven’t submitted it can’t see or take this mock test, and anyone part-way through can’t finish. People who submitted it still see their result. Correct answers show from this time. Clear the date or pick a later one to open it again; picking a later one hides the answers until then.',
  save: 'Save',
  saving: 'Saving…',
  saved: 'Closing date saved.',
  cleared: 'Closing date cleared. It never closes.',
  closeNow: 'Close now',
  closingNow: 'Closing…',
  confirmCloseNowTitle: 'Close this mock test now?',
  confirmCloseNowText:
    'People who haven’t submitted it won’t see it any more, and anyone part-way through can’t finish. People who submitted it still see their result, now with the correct answers. You can open it again with Set closing date.',
  closedNow: 'Closed. Only people who submitted it can still see their result.',
} as const;

export const MOCK_TESTS_LIST = {
  heading: 'Mock tests',
  intro:
    'You get one go at each mock test. Tests marked “Needs a code” need a code from AJ Classes to start.',
  empty: 'No mock tests yet.',
  questions: questionCountText,
  actions: {
    not_started: 'Start',
    in_progress: 'Continue',
    submitted: 'View result',
  } as const satisfies Record<(typeof MOCK_TAKE_STATUSES)[number], string>,
  enterCode: 'Enter code',
} as const;

/** The look of the printed paper: cover tiles, the countdown and the question grid. */
export const MOCK_PAPER = {
  brand: 'AJ Classes · Every student can rise.',
  questionsTile: 'questions',
  minutesTile: 'minutes',
  optionsTile: 'options each',
  diagramTile: 'diagram questions',
  textTile: 'reading texts',
  speaker: (name: string) => `${name}: `,
  textLabel: (title: string) => `Text: ${title}`,
  textFor: (first: number, last: number) =>
    first === last
      ? `Question ${first} is about this text.`
      : `Questions ${first}–${last} are about this text.`,
  questionRange: (first: number, last: number, total: number) =>
    `Questions ${first}–${last} of ${total}`,
  beforeHeading: 'Before you begin',
  timeLeft: (clock: string) => `Time left ${clock}`,
  timeUp: 'Time is up.',
  timeUpSubmitting: 'Time is up. Submitting your answers…',
  timeUpFailed: 'Time is up and your answers are not submitted yet. Press Submit to try again.',
  timeUpNothing: 'Time is up and no answers were saved, so there is nothing to submit.',
  warnings: { 300: '5 minutes left.', 60: '1 minute left.' } as Record<number, string>,
  showGrid: 'All questions',
  hideGrid: 'Hide questions',
  gridLabel: 'Jump to a question',
  jump: (position: number, answered: boolean, marked = false) =>
    `Question ${position}, ${answered ? 'answered' : 'not answered'}${marked ? ', marked for review' : ''}`,
  mark: 'Mark for review',
  marked: 'Marked for review',
  legendAnswered: (count: number) => `Answered: ${count}`,
  legendPending: (count: number) => `Not answered: ${count}`,
  legendReview: (count: number) => `For review: ${count}`,
  keepWorking: 'Keep working',
  reviewHint: 'Choose a number to go back to that question.',
  endOfTest: 'Last question. If you have time left, check your answers with “All questions”.',
  exit: 'Exit',
  exitHint: 'Your answers are saved. The clock keeps running.',
  progress: 'Questions answered',
  timeLimitLabel: 'Time limit in minutes (optional)',
  timeLimitHint: 'Leave empty for no timer. The test submits itself when time runs out.',
  timeLimitLine: (minutes: number) => `Time limit: ${minutes} minutes`,
} as const;

/** The practice tour of the test screen, opened from the cover so it uses no test time. */
export const MOCK_TOUR = {
  invite:
    'New to online mock tests? Try the screen first. It takes a minute and uses no test time.',
  open: 'Take the guided tour',
  title: 'How to take a mock test',
  close: 'End tour',
  back: 'Back',
  next: 'Next',
  finish: 'I’m ready',
  stepOf: (step: number, total: number) => `Step ${step} of ${total}`,
  sampleClock: '35:00',
  samplePrompt: 'Practice question: what comes next?\n| 2 | 4 | 6 | ? |',
  sampleOptions: ['7', '8', '10', '12'],
  steps: [
    {
      spot: 'timer',
      title: 'Watch the clock',
      text: 'It starts when you press Start. You get a warning at 5 minutes and at 1 minute. When time runs out, your answers are sent in for you.',
    },
    {
      spot: 'question',
      title: 'Pick one answer',
      text: 'Tap A, B, C or D. Try it now: this one is only practice. A gold question number means there is a diagram. You can change an answer until you submit.',
    },
    {
      spot: 'answered',
      title: 'Saved as you go',
      text: 'Every answer is saved straight away. This shows how many you have answered.',
    },
    {
      spot: 'grid',
      title: 'Skip and come back',
      text: 'Use Next and Previous to move on. Questions about a reading text share one page with it. Stuck? Move on. “All questions” shows which are still empty and takes you to any of them.',
    },
    {
      spot: 'review',
      title: 'Not sure? Mark it',
      text: 'Press “Mark for review”. The question turns amber in the list, so you remember to come back before you submit.',
    },
    {
      spot: 'submit',
      title: 'Submit when you finish',
      text: 'First you see every question: answered, not answered and marked for review. A wrong answer costs nothing, so guess rather than leave a gap.',
    },
  ],
} as const;

export type MockTourSpot = (typeof MOCK_TOUR.steps)[number]['spot'];

export const MOCK_TAKE_PAGE = {
  back: '← All mock tests',
  instructionsHeading: 'Instructions',
  noInstructions: 'No instructions.',
  questions: questionCountText,
  start: 'Start',
  starting: 'Starting…',
  questionOf: (position: number, total: number) => `Question ${position} of ${total}`,
  previous: 'Previous',
  next: 'Next',
  answered: (answered: number, total: number) => `Answered ${answered} of ${total}`,
  saving: 'Saving…',
  saved: 'Saved',
  notSaved: 'Not saved',
  saveFailed: 'Not saved. Check your connection, then choose your answer again.',
  submit: 'Submit',
  submitting: 'Submitting…',
  confirmSubmitTitle: 'Submit this mock test?',
  marks: MOCK_SCORING.marks,
  totalMarks: MOCK_SCORING.totalMarks,
  passMark: MOCK_SCORING.passMarkLine,
  confirmSubmitText: (unanswered: number) =>
    unanswered === 0
      ? 'You’ve answered every question. You can’t change your answers after this.'
      : `${unanswered === 1 ? '1 question isn’t' : `${unanswered} questions aren’t`} answered yet and will count as incorrect. You can’t change your answers after this.`,
} as const;

export const MOCK_RESULT = {
  heading: 'Your result',
  score: (score: number, total: number, percentage: number) =>
    `${MOCK_SCORING.outOf(score, total)} (${percentage}%)`,
  questionMarks: MOCK_SCORING.outOf,
  // Where the taker stands (docs/delivery/2026-12-11-mock-test-percentile). "So far" until the
  // test's closing date has passed.
  percentile: (percentile: number) =>
    `You scored higher than ${percentile}% of the others who took this test.`,
  percentileSoFar: (percentile: number) =>
    `So far, you have scored higher than ${percentile}% of the others who took this test.`,
  percentilePending:
    'How you compare with others will show here once enough people have taken this test.',
  answersHeading: 'Your answers',
  question: (position: number) => `Question ${position}`,
  yourAnswer: 'Your answer',
  correctAnswer: 'Correct answer',
  noAnswer: 'No answer.',
  explanation: 'Explanation',
  answersHeld: (when: string) =>
    `Correct answers and explanations will show here after this test closes on ${when}.`,
  line: (label: string, text: string) => `${label}: ${text}`,
  choice: (letter: string, text: string) => `${letter}. ${text}`,
} as const;

/** The admin Results page: names and scores only, never answers or e-mail (AC 29 to 35). */
export const MOCK_RESULTS_PAGE = {
  title: (testTitle: string) => `Results: ${testTitle}`,
  intro:
    'Everyone who has submitted this mock test, newest first. Names, codes and scores only. Answers are not shown.',
  back: '← Back to mock test',
  viewResults: 'Results',
  viewResultsFor: (testTitle: string) => `Results for ${testTitle}`,
  tableLabel: 'Mock test results',
  columns: {
    name: 'Name',
    submitted: 'Submitted',
    score: 'Score',
    percentage: 'Percentage',
    result: 'Result',
    code: 'Code',
  },
  noCode: '–',
  nameNotSet: 'Name not set',
  score: MOCK_SCORING.outOf,
  percent: (percentage: number) => `${percentage}%`,
  empty: 'No one has submitted this test yet.',
  showing: (shown: number, total: number) =>
    `Showing ${shown} of ${total} submissions. The oldest are not listed.`,
} as const;

export const MOCK_TESTS_ERROR_BOUNDARY = {
  heading: 'Something went wrong',
  text: "This page couldn't be shown. Please try again, and contact AJ Classes if it keeps happening.",
  tryAgain: 'Try again',
} as const;

export const MOCK_TESTS_LINK_CARD = {
  heading: 'Mock tests',
  text: 'Practise with the mock tests we have released. Some need a code from AJ Classes.',
  link: 'See mock tests',
} as const;

export const MOCK_VALIDATION = {
  title: `Please give the mock test a title (${MOCK_TEST_LIMITS.titleMin}–${MOCK_TEST_LIMITS.titleMax} characters).`,
  instructions: `Please keep the instructions under ${MOCK_TEST_LIMITS.instructionsMax} characters.`,
  prompt: QUESTION_VALIDATION.promptLength,
  optionsCount: `A question needs ${QUESTION_LIMITS.optionsMin}–${QUESTION_LIMITS.optionsMax} options.`,
  optionLength: QUESTION_VALIDATION.optionLength,
  correctOption: QUESTION_VALIDATION.correctOption,
  explanation: QUESTION_VALIDATION.explanationLength,
  closesInvalid: 'Enter a full date and time, or leave it empty.',
  closesInPast: 'The closing date and time must be in the future.',
  tagSubject: 'Please choose a subject.',
  tagStream: 'Please choose a stream.',
  tagYears: 'Please choose one or more years, or Any year.',
  tagKeep: 'A tag that is set can’t be cleared on a released mock test. Choose another value.',
  marks: QUESTION_VALIDATION.marksRange,
  timeLimit: `Please enter a whole number of minutes from ${MOCK_TEST_LIMITS.timeLimitMin} to ${MOCK_TEST_LIMITS.timeLimitMax}, or leave it empty.`,
  passMark: `Please enter a whole number from ${MOCK_TEST_LIMITS.passMarkMin} to ${MOCK_TEST_LIMITS.passMarkMax}, or leave the pass mark empty.`,
} as const;

// Codes (docs/delivery/2026-12-03-mock-test-codes): an admin makes single-use codes for a test
// that needs one; a taker enters one to unlock that test for their own account.
export const MOCK_CODES = {
  heading: 'Codes',
  intro:
    'Each code unlocks this test for one person, once. Codes stop working when the test closes. Give them out yourself, for example after someone pays.',
  noCodeNeeded: 'Anyone signed in can take this test. No code is needed.',
  draftNoCodeHint:
    'To sell this test with codes, turn on “Needs a code” in Edit details before you release it.',
  closedNote: 'This test has closed, so codes no longer work and no new ones can be made.',
  countLabel: 'How many codes',
  countError: `Enter a whole number from ${MOCK_TEST_LIMITS.codesPerGoMin} to ${MOCK_TEST_LIMITS.codesPerGoMax}.`,
  make: 'Make codes',
  making: 'Making…',
  made: (count: number) => (count === 1 ? '1 new code made.' : `${count} new codes made.`),
  copyUnused: 'Copy unused codes',
  copied: (count: number) =>
    count === 1 ? 'Copied 1 unused code.' : `Copied ${count} unused codes.`,
  copyFailed: 'Couldn’t copy. Select the codes in the table and copy them yourself.',
  summary: (unused: number, used: number, cancelled: number) =>
    `${unused} unused, ${used} used, ${cancelled} cancelled`,
  none: 'No codes yet.',
  loadFailed: 'The codes couldn’t be loaded. Refresh the page to try again.',
  tableLabel: 'Codes for this mock test',
  columns: { code: 'Code', status: 'Status', usedBy: 'Used by', when: 'When' },
  status: { unused: 'Unused', used: 'Used', cancelled: 'Cancelled' },
  nameNotSet: 'Name not set',
  cancel: 'Cancel code',
  cancelFor: (code: string) => `Cancel code ${code}`,
  confirmCancelTitle: 'Cancel this code?',
  confirmCancelText: (code: string) =>
    `Nobody will be able to use ${code} after this. You can’t undo it.`,
  cancelled: 'Code cancelled.',
} as const;

export const MOCK_CODE_ENTRY = {
  lockedChip: 'Needs a code',
  heading: 'Enter your code',
  text: 'This mock test needs a code from AJ Classes. Enter it to unlock the test. Each code works once, for one person.',
  label: 'Code',
  hint: 'Capitals, spaces and dashes don’t matter.',
  empty: 'Please enter your code.',
  unlock: 'Unlock',
  unlocking: 'Unlocking…',
  unlocked: 'Unlocked. Start when you’re ready.',
} as const;
