// Mock tests made of components (docs/delivery/2026-12-16-mock-test-components): the limits and
// every word on the admin and taker pages. The database enforces the same limits. To people both
// kinds are a "mock test"; one part of it is a "component".

export const MOCK_EXAM_LIMITS = {
  weightMin: 0,
  weightMax: 100,
  weightTotal: 100,
} as const;

/** Dates of a mock test with components are set and shown in this zone, not the viewer's. */
export const MOCK_EXAM_ZONE_LABEL = 'Melbourne time';

export const MOCK_EXAM_PHASES = ['upcoming', 'open', 'closed'] as const;

function plural(count: number, word: string): string {
  return count === 1 ? `1 ${word}` : `${count} ${word}s`;
}

export const MOCK_EXAM_TIME = {
  opens: (when: string) => `Opens ${when}`,
  closes: (when: string) => `Closes ${when}`,
  closed: (when: string) => `Closed ${when}`,
  results: (when: string) => `Results date ${when}`,
  noClosing: 'No closing date',
  zone: `Times are ${MOCK_EXAM_ZONE_LABEL}.`,
  inZone: (line: string) => `${line} (${MOCK_EXAM_ZONE_LABEL})`,
} as const;

export const MOCK_EXAMS_ADMIN = {
  heading: 'Mock tests with components',
  intro:
    'One mock test made of several timed components. One code unlocks all of them, and each person takes them one at a time.',
  newButton: 'New mock test with components',
  empty: 'No mock tests with components yet.',
  tableLabel: 'Mock tests with components',
  columns: {
    title: 'Title',
    status: 'Status',
    window: 'Open',
    components: 'Components',
    questions: 'Questions',
    takers: 'Takers',
  },
  notSet: 'Dates not set',
} as const;

export const MOCK_EXAM_DIALOG = {
  newHeading: 'New mock test with components',
  editHeading: 'Edit details',
  datesHeading: 'Change dates',
  titleLabel: 'Title',
  instructionsLabel: 'Instructions (optional)',
  opensLabel: `Opens (${MOCK_EXAM_ZONE_LABEL})`,
  closesLabel: `Closes (${MOCK_EXAM_ZONE_LABEL})`,
  resultsLabel: `Results date (${MOCK_EXAM_ZONE_LABEL})`,
  resultsHint:
    'Leave empty for 11:59 pm on the next Monday to Friday after closing. Public holidays aren’t skipped.',
  releasedDatesText:
    'Closing can only move later. Opening can only change before the mock test opens. The results date can be any time from closing.',
  openEndedClosesHint:
    'This type of mock test needs no closing date. Leave empty to keep it open, and set a date when you want it to close.',
  openEndedDatesText:
    'The closing date can be set, moved or removed at any time, but not to a time in the past. Anyone part-way through a component stops at closing. Opening can only change before the mock test opens.',
  create: 'Create mock test',
  creating: 'Creating…',
  save: 'Save',
  saving: 'Saving…',
  needsCodeLabel: 'Needs a code',
  needsCodeHint: 'One code unlocks every component, for one person.',
} as const;

export const MOCK_EXAM_EDIT = {
  back: '← All mock tests',
  draftNote: 'Draft: only admins can see this mock test. Release it when it is ready.',
  releasedNote:
    'Released: components, questions, marks and weightings can’t change. It can go back to draft only until someone finishes a component.',
  editDetails: 'Edit details',
  changeDates: 'Change dates',
  detailsSaved: 'Details saved.',
  datesSaved: 'Dates saved.',
  datesHeading: 'Dates',
  datesMissing: 'No dates yet.',
  instructionsHeading: 'Instructions',
  noInstructions: 'No instructions.',
  release: 'Release',
  confirmReleaseTitle: 'Release this mock test?',
  confirmReleaseText:
    'People will see it now and can start its components while it is open. Components, questions, marks and weightings can’t be changed after this.',
  released: 'Released.',
  takeBack: 'Take back to draft',
  confirmTakeBackTitle: 'Take this mock test back to draft?',
  confirmTakeBackText:
    'People won’t see it until you release it again. Anyone part-way through a component loses their answers. This only works while nobody has finished a component.',
  takenBack: 'Back to draft.',
  deleteDraft: 'Delete draft',
  confirmDeleteTitle: 'Delete this draft?',
  confirmDeleteText: (title: string) =>
    `“${title}”, its components and their questions will be removed.`,
  blockersHeading: 'Before you can release it:',
  blockers: {
    dates: 'Set the opening and closing dates.',
    opening: 'Set the opening date.',
    dateOrder:
      'The opening time must be before the closing time, and the results date can’t be before closing.',
    closesPast: 'The closing time must be in the future.',
    noComponents: 'Add at least one component.',
    noQuestions: (names: string) => `Add a question to: ${names}.`,
    weights: (total: number) => `Weightings total ${total}%. They must total 100%.`,
  },
} as const;

export const MOCK_COMPONENTS = {
  heading: 'Components',
  empty: 'No components yet.',
  add: 'Add component',
  splitEvenly: 'Split weightings evenly',
  total: (total: number) => `Weightings total ${total}%`,
  tableLabel: 'Components',
  columns: {
    order: 'Order',
    name: 'Name',
    time: 'Time',
    weight: 'Weighting',
    passMark: 'Pass mark',
    questions: 'Questions',
  },
  minutes: (minutes: number) => plural(minutes, 'minute'),
  percent: (value: number) => `${value}%`,
  noValue: '–',
  edit: 'Edit',
  editFor: (name: string) => `Edit ${name}`,
  remove: 'Remove',
  removeFor: (name: string) => `Remove ${name}`,
  moveUp: (name: string) => `Move ${name} up`,
  moveDown: (name: string) => `Move ${name} down`,
  confirmRemoveTitle: 'Remove this component?',
  confirmRemoveText: (name: string) => `“${name}” and its questions will be removed.`,
} as const;

export const MOCK_COMPONENT_DIALOG = {
  newHeading: 'New component',
  editHeading: 'Edit component',
  nameLabel: 'Name',
  instructionsLabel: 'Instructions (optional)',
  timeLabel: 'Time limit in minutes',
  weightLabel: 'Weighting (%)',
  weightHint: 'Its share of the final score. All components total 100%.',
  add: 'Add component',
  adding: 'Adding…',
  save: 'Save',
  saving: 'Saving…',
} as const;

export const MOCK_COMPONENT_EDIT = {
  back: '← Back to mock test',
  detailsHeading: 'Component details',
  edit: 'Edit component',
  saved: 'Component saved.',
  time: (minutes: number) => `Time limit: ${plural(minutes, 'minute')}`,
  weight: (value: number) => `Weighting: ${value}%`,
} as const;

export const MOCK_EXAM_LIST = {
  componentCount: (count: number, done: number) =>
    done > 0 ? `${done} of ${plural(count, 'component')} submitted` : plural(count, 'component'),
  open: 'View',
  resume: 'Continue',
} as const;

export const MOCK_EXAM_TAKE = {
  lostText:
    'Time was up before part of your written answer reached us, so that part was not saved. Your other answers were.',
  back: '← All mock tests',
  instructionsHeading: 'Instructions',
  componentsHeading: 'Components',
  rules:
    'Take the components in any order, one at a time. A started component keeps its timer running until you submit it or the time runs out.',
  notOpenYet: 'This mock test hasn’t opened yet, so nothing can be started.',
  closedNote: 'This mock test has closed.',
  allDone: 'You’ve submitted every component.',
  lockedNote: 'Enter your code to start the components.',
  size: (questions: number, minutes: number) =>
    `${plural(questions, 'question')} · ${plural(minutes, 'minute')}`,
  status: { not_started: 'Not started', in_progress: 'In progress', submitted: 'Submitted' },
  start: 'Start',
  startFor: (name: string) => `Start ${name}`,
  resume: 'Resume',
  resumeFor: (name: string) => `Resume ${name}`,
  waiting: (name: string) => `Submit ${name} first.`,
  confirmStartTitle: (name: string) => `Start ${name}?`,
  confirmStartText: (minutes: number) =>
    `You have ${plural(minutes, 'minute')}. The timer keeps running if you leave, and you can’t start another component until this one is submitted or the time runs out.`,
  confirmStartShort: (when: string, minutes: number, left: number) =>
    `This mock test closes ${when}, so you will have only about ${plural(left, 'minute')} of the ${plural(minutes, 'minute')}. The component ends at closing.`,
  confirmStart: 'Start',
} as const;

export const MOCK_EXAM_VALIDATION = {
  title: 'Please give the mock test a title (2–150 characters).',
  name: 'Please give the component a name (2–150 characters).',
  time: 'Please enter a whole number of minutes from 1 to 240.',
  weight: 'Please enter a whole percentage from 0 to 100.',
  dateIncomplete: 'Enter a full date and time, or leave it empty.',
} as const;
