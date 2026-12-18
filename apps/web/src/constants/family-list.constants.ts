// Words for Admin → Families: every family's parents, children and emails on one page.

export const FAMILY_LIST_PAGE = {
  heading: 'Families',
  intro:
    'Parents who share a child are one family, shown with all their children. Deactivated accounts, people with no email and archived students are left out. Only admins see this page.',
  searchLabel: 'Search by name or email',
  familiesHeading: (count: number) => `Families (${count})`,
  columns: { parents: 'Parents', children: 'Children', actions: 'Actions' },
  noName: 'No name yet',
  noChildEmail: 'No account',
  copy: 'Copy emails',
  copyLabel: (names: string) => `Copy the emails of ${names}`,
  copied: (count: number) => (count === 1 ? '1 email copied.' : `${count} emails copied.`),
  copyFailed: 'Your browser didn’t let us copy. Select the emails and copy them yourself.',
  parentsWithoutChildren: (count: number) => `Parents with no child linked (${count})`,
  studentsWithoutParents: (count: number) => `Students with an account and no parent (${count})`,
  otherUsers: (count: number) => `Signed-up users who aren’t parents (${count})`,
  empty: 'Nobody here yet.',
  noMatches: 'Nobody matches that search.',
} as const;
