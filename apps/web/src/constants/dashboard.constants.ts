// Words for the student, parent and signed-up user home pages (cards and quick tiles).

export const DASHBOARD = {
  greeting: (firstName: string) => (firstName ? `Hi ${firstName}` : 'Hi there'),
  attention: 'Needs your attention',
  nothingToDo: 'You’re all caught up.',
  workToDo: (name: string, count: number) =>
    `${name} has ${count === 1 ? '1 piece' : `${count} pieces`} of work to do`,
  viewWork: 'View',
  viewWorkLabel: (name: string) => `View ${name}’s work`,
  toDoChip: (count: number) => `${count} to do`,
  averageChip: (percent: number) => `${percent}% average`,
  quickLinks: 'Quick links',
  contact: 'Contact us',
  pay: 'How to pay',
  codeLine: (name: string, code: string) => `${name}: ${code}`,
  ownCode: (code: string) => `Your code: ${code}`,
  latestNews: 'Latest news',
} as const;
