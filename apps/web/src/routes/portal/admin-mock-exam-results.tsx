// Admin → results of a mock test with components (stories A7, A8): every taker's component scores,
// final score, rank and percentile, before and after publishing, and whether takers and parents see
// component scores.

import Alert from '@mui/material/Alert';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { useLoaderData, useRevalidator } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import {
  LoadError,
  MockAdminResultsTable,
  MockStatCards,
  MockTestsErrorBoundary,
  MockUnmarkedWarning,
  NotFoundPanel,
  PageHeader,
} from '@/components/portal';
import {
  MOCK_ADMIN_RESULTS,
  MOCK_EXAM_RESULT,
  MOCK_EXAM_TIME,
  MOCK_RESULT_DASH,
  PORTAL_SEO,
  adminMockExamPath,
} from '@/constants';
import { formatMelbourne } from '@/lib/melbourne-time';
import { buildPortalMeta } from '@/lib/seo';
import { usePortalAction } from '@/lib/use-portal-action';
import { getMockExamResults, showMockComponentScores } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.adminMockResults);
}

// The layout refuses non-admins; the service sends no request for them.
export async function clientLoader({ params }: ClientLoaderFunctionArgs) {
  return getMockExamResults(params.examId ?? '');
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

function percentText(value: number | null): string {
  return value === null ? MOCK_RESULT_DASH : MOCK_EXAM_RESULT.percent(value);
}

export default function AdminMockExamResultsPage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const revalidator = useRevalidator();
  const action = usePortalAction();

  if (!loaded.ok) {
    return loaded.error === 'notFound' ? (
      <NotFoundPanel />
    ) : (
      <LoadError error={loaded.error} retry />
    );
  }
  const results = loaded.data;

  async function toggle(shown: boolean) {
    const worked = await action.run(
      () => showMockComponentScores(results.examId, shown),
      shown ? MOCK_ADMIN_RESULTS.switchedOn : MOCK_ADMIN_RESULTS.switchedOff,
    );
    if (worked) void revalidator.revalidate();
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        title={MOCK_ADMIN_RESULTS.heading}
        intro={MOCK_ADMIN_RESULTS.intro(results.title, results.rows.length)}
        back={{ to: adminMockExamPath(results.examId), label: MOCK_ADMIN_RESULTS.back }}
      />
      {results.published ? (
        <Alert severity="success">{MOCK_ADMIN_RESULTS.published}</Alert>
      ) : (
        results.unmarked === 0 && (
          <Alert severity="info">
            {results.resultsAt
              ? MOCK_ADMIN_RESULTS.unpublished(
                  MOCK_EXAM_TIME.inZone(formatMelbourne(results.resultsAt)),
                )
              : MOCK_ADMIN_RESULTS.openEnded}
          </Alert>
        )
      )}
      <MockUnmarkedWarning count={results.unmarked} resultsAt={results.resultsAt} />
      {action.notice && <Alert severity="success">{action.notice}</Alert>}
      {action.error && <Alert severity="error">{action.error}</Alert>}
      <FormControlLabel
        label={MOCK_ADMIN_RESULTS.switchLabel}
        control={
          <Switch
            checked={results.showComponentScores}
            disabled={action.busy}
            onChange={(event) => void toggle(event.target.checked)}
          />
        }
      />
      {results.rows.length === 0 ? (
        <Typography color="textSecondary">{MOCK_ADMIN_RESULTS.empty}</Typography>
      ) : (
        <>
          {results.unmarked === 0 && (
            <MockStatCards
              stats={[
                { label: MOCK_ADMIN_RESULTS.highest, value: percentText(results.highest) },
                { label: MOCK_ADMIN_RESULTS.median, value: percentText(results.median) },
                { label: MOCK_ADMIN_RESULTS.lowest, value: percentText(results.lowest) },
              ]}
            />
          )}
          <Typography>{MOCK_ADMIN_RESULTS.openHint}</Typography>
          <MockAdminResultsTable results={results} />
          <Typography variant="body2" color="textSecondary">
            {MOCK_ADMIN_RESULTS.note}
          </Typography>
        </>
      )}
    </Stack>
  );
}
