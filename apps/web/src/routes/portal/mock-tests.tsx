// Mock tests for a student, parent or signed-up user (design §4.3): the released ones, with how
// far this person has got. One page mounted under all three areas; the path says which. It loads
// once per visit, so a mock test released while it is open shows up after a refresh. A closed test
// is listed only for someone who submitted it, marked Closed (ruling S-1). Stream, Subject and
// Year level filters narrow the list on the page only: they don't change who sees what, and a
// reload resets them (categories ACs 19 to 25). A test that needs a code this person hasn't used
// is listed with a Needs a code chip and an Enter code button (docs/delivery/2026-12-03-mock-test-
// codes).

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useRef, useState } from 'react';
import { Link as RouterLink, useLoaderData, useLocation } from 'react-router';

import {
  LoadError,
  MockClosedChip,
  MockCodeNote,
  MockExamCard,
  MockLockedChip,
  MockPassChip,
  MockTagLine,
  MockTakeStatusChip,
  MockTestFilters,
  MockTestsErrorBoundary,
  PageHeader,
} from '@/components/portal';
import { MOCK_TEST_FILTERS, MOCK_TESTS_LIST, PORTAL_SEO, mockTestPath } from '@/constants';
import {
  NO_MOCK_FILTERS,
  filterMockTests,
  isMockLocked,
  mockClosingState,
  mockScoreText,
  mockTestAreaFromPath,
} from '@/lib/mock-tests';
import { buildPortalMeta } from '@/lib/seo';
import { listMyMockExams, listMyMockTests } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.mockTests);
}

// The layout refuses staff and signed-out visitors; the service sends no request for them (BUG-2).
export async function clientLoader() {
  const [tests, exams] = await Promise.all([listMyMockTests(), listMyMockExams()]);
  if (!tests.ok) return tests;
  return exams.ok ? { ...tests, exams: exams.data } : exams;
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

export default function MockTestsPage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const area = mockTestAreaFromPath(useLocation().pathname);
  // Above the early return: hooks must run on every render.
  const [filters, setFilters] = useState(NO_MOCK_FILTERS);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const now = new Date();

  // Clear filters disappears once the list is back, so focus goes to the heading (review-5 #3).
  function clearFilters() {
    setFilters(NO_MOCK_FILTERS);
    headingRef.current?.focus();
  }

  if (!loaded.ok) return <LoadError error={loaded.error} retry />;
  const exams = 'exams' in loaded ? loaded.exams : [];
  const visible = filterMockTests(loaded.data, filters);
  const visibleExams = filterMockTests(exams, filters);
  const total = loaded.data.length + exams.length;

  return (
    <>
      <PageHeader
        title={MOCK_TESTS_LIST.heading}
        intro={MOCK_TESTS_LIST.intro}
        headingRef={headingRef}
      />
      <Stack spacing={2}>
        <MockCodeNote area={area} />
        {/* Nothing to see at all: the plain empty text and no filters (AC 22a). */}
        {total === 0 && <Typography color="textSecondary">{MOCK_TESTS_LIST.empty}</Typography>}
        {total > 0 && <MockTestFilters value={filters} onChange={setFilters} />}
        {/* Filters set and nothing matches: say so, and offer to clear them (AC 22b). */}
        {total > 0 && visible.length + visibleExams.length === 0 && (
          <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
            <Typography color="textSecondary">{MOCK_TEST_FILTERS.noMatch}</Typography>
            <Button variant="outlined" onClick={clearFilters}>
              {MOCK_TEST_FILTERS.clear}
            </Button>
          </Stack>
        )}
        {visibleExams.map((exam) => (
          <MockExamCard key={exam.id} exam={exam} area={area} now={now} />
        ))}
        {visible.map((item) => (
          <Paper key={item.id} variant="outlined" sx={{ p: 3 }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
            >
              <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                <Typography component="h2" sx={{ fontWeight: 700 }}>
                  {item.title}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {MOCK_TESTS_LIST.questions(item.questionCount)}
                </Typography>
                <MockTagLine tags={item.tags} />
                <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1, flexWrap: 'wrap' }}>
                  <MockTakeStatusChip status={item.status} />
                  {isMockLocked(item) && <MockLockedChip />}
                  {mockClosingState(item.closesAt, now) === 'closed' && <MockClosedChip />}
                </Stack>
                {item.status === 'submitted' &&
                  item.score !== null &&
                  item.total !== null &&
                  item.percentage !== null && (
                    <Stack
                      direction="row"
                      spacing={1}
                      useFlexGap
                      sx={{ mt: 1, alignItems: 'center', flexWrap: 'wrap' }}
                    >
                      <Typography sx={{ fontWeight: 700 }}>
                        {mockScoreText(item.score, item.total, item.percentage)}
                      </Typography>
                      <MockPassChip passed={item.passed} />
                    </Stack>
                  )}
              </Box>
              <Button
                variant={item.status === 'submitted' ? 'outlined' : 'contained'}
                component={RouterLink}
                to={mockTestPath(area, item.id)}
              >
                {isMockLocked(item)
                  ? MOCK_TESTS_LIST.enterCode
                  : MOCK_TESTS_LIST.actions[item.status]}
              </Button>
            </Stack>
          </Paper>
        ))}
      </Stack>
    </>
  );
}
