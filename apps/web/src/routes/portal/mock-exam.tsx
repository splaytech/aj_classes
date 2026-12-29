// One mock test with components for a taker (stories S1 to S5): when it is open, a code if one is
// needed, and each component with Start or Resume. Components are taken in any order, one at a
// time. Nothing here shows a score: once results are published
// it links to the result page.

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import {
  Link as RouterLink,
  useLoaderData,
  useLocation,
  useNavigate,
  useRevalidator,
} from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import {
  ConfirmDialog,
  LoadError,
  MockCodeForm,
  MockLockedChip,
  MockTagLine,
  MockTestsErrorBoundary,
  NotFoundPanel,
  PageHeader,
  SectionCard,
} from '@/components/portal';
import {
  MOCK_EXAM_RESULT,
  MOCK_EXAM_TAKE,
  MOCK_EXAM_TIME,
  PORTAL_SEO,
  mockComponentPath,
  mockExamResultPath,
  mockTestsPath,
} from '@/constants';
import { formatMelbourne } from '@/lib/melbourne-time';
import { hasAnyTag, pendingResultsText, runningComponent, shortMinutes } from '@/lib/mock-exams';
import { mockTestAreaFromPath } from '@/lib/mock-tests';
import { buildPortalMeta } from '@/lib/seo';
import { usePortalAction } from '@/lib/use-portal-action';
import { getMyMockExam, redeemMockExamCode, startMockComponent } from '@/services';
import type { MockExamView } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.mockTest);
}

export async function clientLoader({ params }: ClientLoaderFunctionArgs) {
  return getMyMockExam(params.examId ?? '');
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

type Component = MockExamView['components'][number];

export default function MockExamPage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const revalidator = useRevalidator();
  const navigate = useNavigate();
  const location = useLocation();
  const area = mockTestAreaFromPath(location.pathname);
  const lostText = (location.state as { lostText?: boolean } | null)?.lostText === true;
  const action = usePortalAction();
  const [starting, setStarting] = useState<{ component: Component; text: string } | null>(null);

  if (!loaded.ok) {
    return loaded.error === 'notFound' ? (
      <NotFoundPanel />
    ) : (
      <LoadError error={loaded.error} retry />
    );
  }
  const exam = loaded.data;
  const running = runningComponent(exam);
  const allDone = exam.components.every((component) => component.status === 'submitted');
  const open = exam.phase === 'open';
  const tookPart = exam.components.some((component) => component.status !== 'not_started');

  function askToStart(component: Component) {
    const left = shortMinutes(exam, component.timeLimitMinutes);
    const text =
      left === null || !exam.closesAt
        ? MOCK_EXAM_TAKE.confirmStartText(component.timeLimitMinutes)
        : MOCK_EXAM_TAKE.confirmStartShort(
            formatMelbourne(exam.closesAt),
            component.timeLimitMinutes,
            left,
          );
    setStarting({ component, text });
  }

  async function start() {
    if (!starting) return;
    const { id } = starting.component;
    const worked = await action.run(() => startMockComponent(id));
    setStarting(null);
    if (worked) void navigate(mockComponentPath(area, exam.id, id));
    else void revalidator.revalidate();
  }

  return (
    <>
      <PageHeader
        title={exam.title}
        back={{ to: mockTestsPath(area), label: MOCK_EXAM_TAKE.back }}
        meta={
          <>
            {exam.locked && <MockLockedChip />}
            {hasAnyTag(exam.tags) && <MockTagLine tags={exam.tags} />}
          </>
        }
      />
      <Stack spacing={3}>
        <Box>
          <Typography sx={{ fontWeight: 700 }}>
            {MOCK_EXAM_TIME.opens(formatMelbourne(exam.opensAt))}
          </Typography>
          {exam.closesAt && (
            <Typography sx={{ fontWeight: 700 }}>
              {MOCK_EXAM_TIME.closes(formatMelbourne(exam.closesAt))}
            </Typography>
          )}
          {!exam.resultsReady && (
            <Typography>{pendingResultsText(exam.resultsAt, new Date())}</Typography>
          )}
          <Typography variant="body2" color="textSecondary">
            {MOCK_EXAM_TIME.zone}
          </Typography>
        </Box>
        {exam.phase === 'upcoming' && <Alert severity="info">{MOCK_EXAM_TAKE.notOpenYet}</Alert>}
        {exam.phase === 'closed' && <Alert severity="info">{MOCK_EXAM_TAKE.closedNote}</Alert>}
        {lostText && <Alert severity="warning">{MOCK_EXAM_TAKE.lostText}</Alert>}
        {allDone && <Alert severity="success">{MOCK_EXAM_TAKE.allDone}</Alert>}
        {action.error && <Alert severity="error">{action.error}</Alert>}
        {exam.resultsReady && tookPart && (
          <Box>
            <Button
              variant="contained"
              component={RouterLink}
              to={mockExamResultPath(area, exam.id)}
            >
              {MOCK_EXAM_RESULT.view}
            </Button>
          </Box>
        )}

        {exam.locked && exam.phase !== 'closed' && (
          <MockCodeForm
            testId={exam.id}
            redeem={redeemMockExamCode}
            onUnlocked={() => void revalidator.revalidate()}
          />
        )}

        {exam.instructions && (
          <SectionCard title={MOCK_EXAM_TAKE.instructionsHeading}>
            <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
              {exam.instructions}
            </Typography>
          </SectionCard>
        )}

        <SectionCard title={MOCK_EXAM_TAKE.componentsHeading}>
          <Stack spacing={2}>
            <Typography>{MOCK_EXAM_TAKE.rules}</Typography>
            {exam.locked && open && (
              <Typography color="textSecondary">{MOCK_EXAM_TAKE.lockedNote}</Typography>
            )}
            {exam.components.map((component) => (
              <Paper key={component.id} variant="outlined" sx={{ p: 2 }}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={2}
                  sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
                >
                  <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                    <Typography component="h3" sx={{ fontWeight: 700 }}>
                      {component.title}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {MOCK_EXAM_TAKE.size(component.questionCount, component.timeLimitMinutes)}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                    <Chip
                      size="small"
                      variant="outlined"
                      label={MOCK_EXAM_TAKE.status[component.status]}
                    />
                    {open && !exam.locked && component.status === 'in_progress' && (
                      <Button
                        variant="contained"
                        component={RouterLink}
                        to={mockComponentPath(area, exam.id, component.id)}
                        aria-label={MOCK_EXAM_TAKE.resumeFor(component.title)}
                      >
                        {MOCK_EXAM_TAKE.resume}
                      </Button>
                    )}
                    {open && !exam.locked && component.status === 'not_started' && (
                      <Button
                        variant="contained"
                        disabled={running !== null || action.busy}
                        onClick={() => askToStart(component)}
                        aria-label={MOCK_EXAM_TAKE.startFor(component.title)}
                      >
                        {MOCK_EXAM_TAKE.start}
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </Paper>
            ))}
            {running && open && (
              <Typography color="textSecondary">{MOCK_EXAM_TAKE.waiting(running.title)}</Typography>
            )}
          </Stack>
        </SectionCard>
      </Stack>

      <ConfirmDialog
        open={starting !== null}
        title={MOCK_EXAM_TAKE.confirmStartTitle(starting?.component.title ?? '')}
        text={starting?.text ?? ''}
        confirmLabel={MOCK_EXAM_TAKE.confirmStart}
        busy={action.busy}
        onConfirm={start}
        onClose={() => setStarting(null)}
      />
    </>
  );
}
