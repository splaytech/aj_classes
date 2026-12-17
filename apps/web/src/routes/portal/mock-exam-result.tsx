// A taker's result of a mock test with components (story S8), once results are published: final
// score, rank and percentile, component scores if the admin allows, and the answers.

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { Link as RouterLink, useLoaderData, useLocation } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import {
  LoadError,
  MockResultAnswers,
  MockStanding,
  MockTestsErrorBoundary,
  NotFoundPanel,
  PageHeader,
} from '@/components/portal';
import { MOCK_EXAM_RESULT, PORTAL_SEO, mockExamPath, mockLeaderboardPath } from '@/constants';
import { pendingResultsText } from '@/lib/mock-exams';
import { mockTestAreaFromPath } from '@/lib/mock-tests';
import { buildPortalMeta } from '@/lib/seo';
import { getMyMockExamResult } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.mockResult);
}

export async function clientLoader({ params }: ClientLoaderFunctionArgs) {
  return getMyMockExamResult(params.examId ?? '');
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

export default function MockExamResultPage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const area = mockTestAreaFromPath(useLocation().pathname);

  if (!loaded.ok) {
    return loaded.error === 'notFound' ? (
      <NotFoundPanel />
    ) : (
      <LoadError error={loaded.error} retry />
    );
  }
  const { examId, title, resultsAt, standing } = loaded.data;

  return (
    <>
      <PageHeader
        title={MOCK_EXAM_RESULT.heading}
        intro={title}
        back={{ to: mockExamPath(area, examId), label: MOCK_EXAM_RESULT.back }}
      />
      {standing ? (
        <Stack spacing={3}>
          <Box>
            <Button
              variant="outlined"
              component={RouterLink}
              to={mockLeaderboardPath(area, examId)}
            >
              {MOCK_EXAM_RESULT.leaderboard}
            </Button>
          </Box>
          <MockStanding standing={standing} scoreHeading={MOCK_EXAM_RESULT.yourScore} />
          <MockResultAnswers components={standing.components} />
        </Stack>
      ) : (
        <Alert severity="info">{pendingResultsText(resultsAt, new Date())}</Alert>
      )}
    </>
  );
}
