// One mock test for a student, parent or signed-up user (design §4.3). Not started: the
// instructions and a Start button. In progress: the take form. Submitted: the result. One page
// mounted under all three areas; the path says which. The database only returns the answer keys
// once this person has submitted, and only for released tests. A test that needs a code this person
// hasn't used shows the code form instead of Start (docs/delivery/2026-12-03-mock-test-codes).

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useState } from 'react';
import { Link, useLoaderData, useLocation, useRevalidator } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import {
  LoadError,
  MockCodeForm,
  MockLockedChip,
  MockTagLine,
  MockTestCover,
  MockTakeStatusChip,
  MockTestResult,
  MockTestsErrorBoundary,
  MockTestTakeForm,
  MockTour,
  NotFoundPanel,
  PageHeader,
} from '@/components/portal';
import { MOCK_TAKE_PAGE, PORTAL_SEO, mockTestsPath } from '@/constants';
import { mockTestAreaFromPath } from '@/lib/mock-tests';
import { buildPortalMeta } from '@/lib/seo';
import { usePortalAction } from '@/lib/use-portal-action';
import { getMockCover, getMockPassages, getMyMockTest, startMockTest } from '@/services';
import type { MockCover, MockTestView } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.mockTest);
}

// The layout refuses staff and signed-out visitors; the service sends no request for them (BUG-2).
export async function clientLoader({ params }: ClientLoaderFunctionArgs) {
  const testId = params.testId ?? '';
  const [loaded, cover] = await Promise.all([getMyMockTest(testId), getMockCover(testId)]);
  if (!loaded.ok) return loaded;
  // Texts belong to the questions, so they exist only while the test is being sat. A submitted
  // test shows its marks only, and the database sends no texts for it.
  const passages = loaded.data.status === 'in_progress' ? await getMockPassages(testId) : null;
  // Never show questions without their text: say the page couldn't load, with a retry.
  if (passages && !passages.ok) return passages;
  // The cover only adds the timer and a few figures: without it the test still works.
  return { ...loaded, cover: cover.ok ? cover.data : null, passages: passages?.data ?? [] };
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

export default function MockTestPage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const revalidator = useRevalidator();
  const area = mockTestAreaFromPath(useLocation().pathname);
  // Start and Submit replace the button just used, so the view that appears takes focus (never on
  // first load: that would skip the skip link).
  const [focusNewView, setFocusNewView] = useState(false);

  function showNewView() {
    setFocusNewView(true);
    void revalidator.revalidate();
  }

  if (!loaded.ok) {
    return loaded.error === 'notFound' ? (
      <NotFoundPanel />
    ) : (
      <LoadError error={loaded.error} retry />
    );
  }
  const test = loaded.data;

  return (
    <>
      {test.status === 'not_started' ? (
        // The cover carries the title, so the page header would only repeat it.
        <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', alignItems: 'center', mb: 2 }}>
          <Link to={mockTestsPath(area)}>{MOCK_TAKE_PAGE.back}</Link>
          <MockTakeStatusChip status={test.status} />
          {test.locked && <MockLockedChip />}
          <MockTagLine tags={test.tags} />
        </Stack>
      ) : (
        <PageHeader
          title={test.title}
          back={{ to: mockTestsPath(area), label: MOCK_TAKE_PAGE.back }}
          meta={
            <>
              <MockTakeStatusChip status={test.status} />
              {test.locked && <MockLockedChip />}
              <MockTagLine tags={test.tags} />
            </>
          }
        />
      )}
      {test.status === 'not_started' && (
        <Intro test={test} cover={loaded.cover} onStarted={showNewView} />
      )}
      {test.status === 'in_progress' && (
        <MockTestTakeForm
          test={test}
          passages={loaded.passages}
          secondsLeft={loaded.cover?.secondsLeft ?? null}
          exitTo={mockTestsPath(area)}
          onSubmitted={showNewView}
          focusOnShow={focusNewView}
        />
      )}
      {test.status === 'submitted' && <MockTestResult test={test} focusOnShow={focusNewView} />}
    </>
  );
}

type IntroProps = { test: MockTestView; cover: MockCover | null; onStarted: () => void };

function Intro({ test, cover, onStarted }: IntroProps) {
  const action = usePortalAction();
  const revalidator = useRevalidator();

  async function start() {
    if (await action.run(() => startMockTest(test.id))) onStarted();
  }

  return (
    <Stack spacing={4}>
      <MockTestCover test={test} cover={cover}>
        <MockTour />
        {test.locked ? (
          <MockCodeForm testId={test.id} onUnlocked={() => void revalidator.revalidate()} />
        ) : (
          <>
            {action.error && <Alert severity="error">{action.error}</Alert>}
            <Stack direction="row">
              <Button variant="contained" size="large" disabled={action.busy} onClick={start}>
                {action.busy ? MOCK_TAKE_PAGE.starting : MOCK_TAKE_PAGE.start}
              </Button>
            </Stack>
          </>
        )}
      </MockTestCover>
    </Stack>
  );
}
