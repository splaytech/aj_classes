// The leaderboard of one mock test with components: for someone who took it, and for a parent of a
// child who did (the address then names the child). No names.

import { useLoaderData, useLocation } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import {
  LoadError,
  MockLeaderboardTable,
  MockTestsErrorBoundary,
  NotFoundPanel,
  PageHeader,
} from '@/components/portal';
import {
  MOCK_LEADERBOARD,
  PORTAL_SEO,
  mockExamResultPath,
  parentChildMockResultPath,
} from '@/constants';
import { mockTestAreaFromPath } from '@/lib/mock-tests';
import { buildPortalMeta } from '@/lib/seo';
import { getChildMockLeaderboard, getMyMockLeaderboard } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.mockLeaderboard);
}

export async function clientLoader({ params }: ClientLoaderFunctionArgs) {
  const examId = params.examId ?? '';
  const studentId = params.studentId ?? null;
  const board = studentId
    ? await getChildMockLeaderboard(studentId, examId)
    : await getMyMockLeaderboard(examId);
  return { studentId, board };
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

export default function MockLeaderboardPage() {
  const { studentId, board } = useLoaderData<typeof clientLoader>();
  const { pathname } = useLocation();

  if (!board.ok) {
    return board.error === 'notFound' ? <NotFoundPanel /> : <LoadError error={board.error} retry />;
  }
  const { examId, title, rows } = board.data;
  const back = studentId
    ? parentChildMockResultPath(studentId, examId)
    : mockExamResultPath(mockTestAreaFromPath(pathname), examId);

  return (
    <>
      <PageHeader
        title={MOCK_LEADERBOARD.heading}
        intro={MOCK_LEADERBOARD.intro(title)}
        back={{ to: back, label: MOCK_LEADERBOARD.back }}
      />
      <MockLeaderboardTable
        rows={rows}
        ownLabel={studentId ? MOCK_LEADERBOARD.child : MOCK_LEADERBOARD.you}
      />
    </>
  );
}
