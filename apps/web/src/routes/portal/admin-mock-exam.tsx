// Admin → one mock test made of components (stories A1, A2, A4 to A6): its dates, components and
// codes, release and take back. The database enforces every rule; the page lists what is still
// missing before a release.

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link as RouterLink, useLoaderData, useNavigate, useRevalidator } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import {
  ConfirmDialog,
  LoadError,
  MockClosedChip,
  MockCodesPanel,
  MockExamComponentList,
  MockExamDatesDialog,
  MockExamDialog,
  MockTagLine,
  MockTestStatusChip,
  MockTestsErrorBoundary,
  MockUnmarkedWarning,
  NotFoundPanel,
  PageHeader,
  SectionCard,
} from '@/components/portal';
import type { MockCodesApi } from '@/components/portal';
import {
  MOCK_ADMIN_RESULTS,
  MOCK_EXAM_EDIT,
  MOCK_EXAM_TIME,
  PORTAL_ROUTES,
  PORTAL_SEO,
  adminMockExamResultsPath,
} from '@/constants';
import { formatMelbourne } from '@/lib/melbourne-time';
import { releaseBlockers } from '@/lib/mock-exams';
import { mockClosingState } from '@/lib/mock-tests';
import { buildPortalMeta } from '@/lib/seo';
import { usePortalAction } from '@/lib/use-portal-action';
import {
  deleteMockExam,
  getMockExamForEdit,
  getMockMarkingQueue,
  listMockExamCodes,
  makeMockExamCodes,
  releaseMockExam,
  withdrawMockExam,
} from '@/services';
import type { MockExamDraftView } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.adminMockTest);
}

// The layout refuses non-admins; the service sends no request for them.
export async function clientLoader({ params }: ClientLoaderFunctionArgs) {
  const exam = await getMockExamForEdit(params.examId ?? '');
  if (!exam.ok || exam.data.status !== 'released') return { ...exam, unmarked: 0 };
  // A warning only: the page works without it.
  const queue = await getMockMarkingQueue();
  const waiting = queue.ok ? queue.data.find((item) => item.examId === exam.data.id) : undefined;
  const unmarked = waiting?.components.reduce((sum, item) => sum + item.toMark, 0) ?? 0;
  return { ...exam, unmarked };
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

const EXAM_CODES: MockCodesApi = {
  list: (examId) => listMockExamCodes(examId),
  make: (examId, count) => makeMockExamCodes(examId, count),
};

type Confirming = 'details' | 'dates' | 'release' | 'takeBack' | 'delete' | null;

export default function AdminMockExamPage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const revalidator = useRevalidator();
  const navigate = useNavigate();
  const action = usePortalAction();
  const [open, setOpen] = useState<Confirming>(null);

  if (!loaded.ok) {
    return loaded.error === 'notFound' ? (
      <NotFoundPanel />
    ) : (
      <LoadError error={loaded.error} retry />
    );
  }
  const exam = loaded.data;
  const isDraft = exam.status === 'draft';
  const now = new Date();
  const isClosed = !isDraft && mockClosingState(exam.closesAt, now) === 'closed';
  const blockers = isDraft ? releaseBlockers(exam, now) : [];

  function reload() {
    void revalidator.revalidate();
  }

  function saved(notice: string) {
    setOpen(null);
    action.announce(notice);
    reload();
  }

  async function confirm(step: () => ReturnType<typeof releaseMockExam>, notice: string) {
    const worked = await action.run(step, notice);
    setOpen(null);
    if (worked) reload();
  }

  async function confirmDelete() {
    const worked = await action.run(() => deleteMockExam(exam.id));
    setOpen(null);
    if (worked) void navigate(PORTAL_ROUTES.adminMockTests);
  }

  const button = (name: Confirming, label: string, primary = false) => (
    <Button
      variant={primary ? 'contained' : 'outlined'}
      color={name === 'delete' ? 'error' : 'primary'}
      disabled={action.busy || (name === 'release' && blockers.length > 0)}
      onClick={() => setOpen(name)}
    >
      {label}
    </Button>
  );

  return (
    <>
      <PageHeader
        title={exam.title}
        back={{ to: PORTAL_ROUTES.adminMockTests, label: MOCK_EXAM_EDIT.back }}
        meta={
          <>
            <MockTestStatusChip status={exam.status} />
            {isClosed && <MockClosedChip />}
          </>
        }
        actions={
          isDraft ? (
            <>
              {button('details', MOCK_EXAM_EDIT.editDetails)}
              {button('release', MOCK_EXAM_EDIT.release, true)}
              {button('delete', MOCK_EXAM_EDIT.deleteDraft)}
            </>
          ) : (
            <>
              <Button
                variant="contained"
                component={RouterLink}
                to={adminMockExamResultsPath(exam.id)}
              >
                {MOCK_ADMIN_RESULTS.button}
              </Button>
              {button('dates', MOCK_EXAM_EDIT.changeDates)}
              {button('takeBack', MOCK_EXAM_EDIT.takeBack)}
            </>
          )
        }
      />

      <Stack spacing={4}>
        {action.notice && <Alert severity="success">{action.notice}</Alert>}
        {action.error && <Alert severity="error">{action.error}</Alert>}
        <Alert severity="info">
          {isDraft ? MOCK_EXAM_EDIT.draftNote : MOCK_EXAM_EDIT.releasedNote}
        </Alert>
        {blockers.length > 0 && (
          <Alert severity="warning">
            {MOCK_EXAM_EDIT.blockersHeading}
            <ul>
              {blockers.map((blocker) => (
                <li key={blocker}>{blocker}</li>
              ))}
            </ul>
          </Alert>
        )}

        <MockUnmarkedWarning count={loaded.unmarked ?? 0} resultsAt={exam.resultsAt} />

        <Dates exam={exam} />

        <MockExamComponentList
          examId={exam.id}
          components={exam.components}
          editable={isDraft}
          onChanged={reload}
        />

        <MockCodesPanel
          testId={exam.id}
          needsCode={exam.needsCode}
          isDraft={isDraft}
          isClosed={isClosed}
          api={EXAM_CODES}
        />

        <SectionCard title={MOCK_EXAM_EDIT.instructionsHeading}>
          <Stack spacing={2}>
            <MockTagLine tags={exam.tags} />
            <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
              {exam.instructions || MOCK_EXAM_EDIT.noInstructions}
            </Typography>
          </Stack>
        </SectionCard>
      </Stack>

      {open === 'details' && (
        <MockExamDialog
          existing={exam}
          onSaved={() => saved(MOCK_EXAM_EDIT.detailsSaved)}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'dates' && (
        <MockExamDatesDialog
          exam={exam}
          onSaved={() => saved(MOCK_EXAM_EDIT.datesSaved)}
          onClose={() => setOpen(null)}
        />
      )}
      <ConfirmDialog
        open={open === 'release'}
        title={MOCK_EXAM_EDIT.confirmReleaseTitle}
        text={MOCK_EXAM_EDIT.confirmReleaseText}
        confirmLabel={MOCK_EXAM_EDIT.release}
        busy={action.busy}
        onConfirm={() => confirm(() => releaseMockExam(exam.id), MOCK_EXAM_EDIT.released)}
        onClose={() => setOpen(null)}
      />
      <ConfirmDialog
        open={open === 'takeBack'}
        title={MOCK_EXAM_EDIT.confirmTakeBackTitle}
        text={MOCK_EXAM_EDIT.confirmTakeBackText}
        confirmLabel={MOCK_EXAM_EDIT.takeBack}
        busy={action.busy}
        onConfirm={() => confirm(() => withdrawMockExam(exam.id), MOCK_EXAM_EDIT.takenBack)}
        onClose={() => setOpen(null)}
      />
      <ConfirmDialog
        open={open === 'delete'}
        title={MOCK_EXAM_EDIT.confirmDeleteTitle}
        text={MOCK_EXAM_EDIT.confirmDeleteText(exam.title)}
        confirmLabel={MOCK_EXAM_EDIT.deleteDraft}
        destructive
        busy={action.busy}
        onConfirm={confirmDelete}
        onClose={() => setOpen(null)}
      />
    </>
  );
}

function Dates({ exam }: { exam: MockExamDraftView }) {
  const lines = [
    exam.opensAt && MOCK_EXAM_TIME.opens(formatMelbourne(exam.opensAt)),
    exam.closesAt && MOCK_EXAM_TIME.closes(formatMelbourne(exam.closesAt)),
    exam.opensAt && exam.openEnded && !exam.closesAt && MOCK_EXAM_TIME.noClosing,
    exam.resultsAt && MOCK_EXAM_TIME.results(formatMelbourne(exam.resultsAt)),
  ].filter((line): line is string => Boolean(line));

  return (
    <SectionCard title={MOCK_EXAM_EDIT.datesHeading}>
      <Stack spacing={1}>
        {lines.length === 0 && (
          <Typography color="textSecondary">{MOCK_EXAM_EDIT.datesMissing}</Typography>
        )}
        {lines.map((line) => (
          <Typography key={line}>{line}</Typography>
        ))}
        <Typography variant="body2" color="textSecondary">
          {MOCK_EXAM_TIME.zone}
        </Typography>
      </Stack>
    </SectionCard>
  );
}
