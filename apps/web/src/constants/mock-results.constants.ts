// Words on the results of a mock test with components: a taker's and a parent's result, the
// leaderboard and the admin results table.

export const MOCK_RESULT_DASH = '–';

export const MOCK_EXAM_RESULT = {
  heading: 'Your result',
  childHeading: (name: string) => `${name}’s result`,
  back: '← Back to mock test',
  due: (when: string) => `Results are due ${when}`,
  dueWhenFinished: 'The score shows here once every component is submitted and marked.',
  finalScore: 'Final score',
  rank: 'Rank',
  percentile: 'Percentile',
  percentileHint: 'Shown once 10 people have taken it.',
  percent: (value: number) => `${value.toFixed(1)}%`,
  componentsHeading: 'Component scores',
  component: 'Component',
  yourScore: 'Your score',
  childScore: 'Score',
  weighting: 'Weighting',
  notAttempted: 'Not attempted',
  barFor: (name: string) => `${name} score`,
  view: 'View result',
  viewFor: (title: string) => `View result for ${title}`,
  leaderboard: 'Leaderboard',
  childSection: 'Mock test results',
} as const;

export const MOCK_LEADERBOARD = {
  heading: 'Leaderboard',
  intro: (title: string) => `${title} · No names are shown.`,
  back: '← Back to result',
  tableLabel: 'Leaderboard',
  rank: 'Rank',
  who: 'Whose row',
  score: 'Final score',
  percentile: 'Percentile',
  you: 'You',
  child: 'Your child',
  gap: '…',
} as const;

export const MOCK_ADMIN_RESULTS = {
  heading: 'Results',
  button: 'Results',
  back: '← Back to mock test',
  intro: (title: string, takers: number) =>
    `${title} · ${takers === 1 ? '1 taker' : `${takers} takers`}`,
  empty: 'Nobody has started a component yet.',
  published: 'Results are published.',
  unpublished: (when: string) =>
    `Not published yet. Students and parents see their results from ${when}.`,
  openEnded:
    'Students and parents see their own score once every component is submitted and marked.',
  highest: 'Highest',
  median: 'Median',
  lowest: 'Lowest',
  switchLabel: 'Students and parents can see component scores',
  switchedOn: 'Component scores are now shown to students and parents.',
  switchedOff: 'Component scores are now hidden from students and parents.',
  tableLabel: 'Results of every taker',
  rank: 'Rank',
  student: 'Student',
  noName: 'No name',
  answersFor: (name: string) => `Answers and marks of ${name}`,
  openHint: 'Select a name to see that person’s answers and marks. Only admins can see them.',
  componentColumn: (title: string, median: number | null) =>
    median === null ? title : `${title} (${median.toFixed(1)})`,
  final: 'Final',
  percentile: 'Percentile',
  inProgress: 'In progress',
  note: 'Column headings show the middle score. A component not attempted, or still running, counts as zero.',
} as const;

/** The admin page with one person's answers. Takers and parents have no such page. */
export const MOCK_TAKER_ANSWERS = {
  intro: (title: string) => `${title} · Only admins can see these answers.`,
  back: '← Back to results',
  tableLabel: 'Marks for each component',
  marksColumn: 'Marks',
  marks: (score: number, total: number) =>
    total === 0
      ? `${score} of ${total}`
      : `${score} of ${total} (${((score * 100) / total).toFixed(1)}%)`,
  onlyMistakes: 'Only show questions without full marks',
  noMistakes: 'Full marks: nothing to go over.',
  nothingSubmitted: 'No component is submitted yet. Answers show here once one is.',
  chosen: 'Student’s answer',
  writtenAnswer: 'Student’s written answer',
  outcomes: {
    correct: 'Correct',
    partly: 'Partly correct',
    incorrect: 'Incorrect',
    blank: 'Not answered',
    unmarked: 'Being marked',
  },
} as const;
