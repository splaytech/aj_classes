// A parent's view of one child's result (story P1): final score, rank, percentile and, if the
// admin allows, component scores. Never the paper or the answers.

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { Link as RouterLink, useLoaderData } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import {
  LoadError,
  MockStanding,
  MockTestsErrorBoundary,
  NotFoundPanel,
  PageHeader,
} from '@/components/portal';
import {
  MOCK_EXAM_RESULT,
  PARENT_CHILD_PAGE,
  PORTAL_SEO,
  parentChildMockLeaderboardPath,
  parentChildPath,
} from '@/constants';
import { pendingResultsText } from '@/lib/mock-exams';
import { buildPortalMeta } from '@/lib/seo';
import { getChildMockResult, listMyChildren } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.mockResult);
}

export async function clientLoader({ params }: ClientLoaderFunctionArgs) {
  const studentId = params.studentId ?? '';
  const [children, result] = await Promise.all([
    listMyChildren(),
    getChildMockResult(studentId, params.examId ?? ''),
  ]);
  return { studentId, children, result };
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

export default function ParentChildMockResultPage() {
  const { studentId, children, result } = useLoaderData<typeof clientLoader>();

  if (!children.ok) return <LoadError error={children.error} retry />;
  if (!result.ok && result.error !== 'notFound') return <LoadError error={result.error} retry />;
  const child = children.data.find((item) => item.id === studentId);
  if (!child || !result.ok) return <NotFoundPanel />;
  const { examId, title, resultsAt, standing } = result.data;

  return (
    <>
      <PageHeader
        title={MOCK_EXAM_RESULT.childHeading(child.fullName)}
        intro={title}
        back={{ to: parentChildPath(studentId), label: PARENT_CHILD_PAGE.back }}
      />
      {standing ? (
        <Stack spacing={3}>
          {standing.ranked && (
            <Box>
              <Button
                variant="outlined"
                component={RouterLink}
                to={parentChildMockLeaderboardPath(studentId, examId)}
              >
                {MOCK_EXAM_RESULT.leaderboard}
              </Button>
            </Box>
          )}
          <MockStanding standing={standing} scoreHeading={MOCK_EXAM_RESULT.childScore} />
        </Stack>
      ) : (
        <Alert severity="info">{pendingResultsText(resultsAt, new Date())}</Alert>
      )}
    </>
  );
}
