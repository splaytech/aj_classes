// Marking: the written mock test answers waiting for a mark, by component (stories T1 to T3).
// Tutors and admins with two-step sign-in.

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useLoaderData } from 'react-router';

import { LoadError, MockTestsErrorBoundary, PageHeader, SectionCard } from '@/components/portal';
import {
  MOCK_EXAM_TIME,
  MOCK_MARKING,
  PORTAL_QUERY,
  PORTAL_ROUTES,
  PORTAL_SEO,
  markingComponentPath,
} from '@/constants';
import { formatMelbourne } from '@/lib/melbourne-time';
import { buildPortalMeta } from '@/lib/seo';
import { getMockMarkingQueue } from '@/services';

import { useStaffAccess } from './staff-layout';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.marking);
}

export async function clientLoader() {
  return getMockMarkingQueue();
}

export function ErrorBoundary() {
  return <MockTestsErrorBoundary />;
}

export default function MarkingPage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const access = useStaffAccess();
  const header = <PageHeader title={MOCK_MARKING.heading} intro={MOCK_MARKING.intro} />;

  if (access.aal !== 'aal2') {
    return (
      <>
        {header}
        <Alert
          severity="info"
          action={
            <Button
              component={RouterLink}
              to={`${PORTAL_ROUTES.twoStepSetup}?${PORTAL_QUERY.next}=${PORTAL_ROUTES.marking}`}
              size="small"
            >
              {MOCK_MARKING.twoStepLink}
            </Button>
          }
        >
          {MOCK_MARKING.twoStep}
        </Alert>
      </>
    );
  }
  if (!loaded.ok) return <LoadError error={loaded.error} retry />;
  const now = new Date();

  return (
    <>
      {header}
      <Stack spacing={3}>
        {loaded.data.length === 0 && (
          <Typography color="textSecondary">{MOCK_MARKING.empty}</Typography>
        )}
        {loaded.data.map((exam) => (
          <SectionCard key={exam.examId} title={exam.title}>
            <Stack spacing={2}>
              {exam.resultsAt && (
                <Typography color="textSecondary">
                  {MOCK_EXAM_TIME.inZone(MOCK_MARKING.results(formatMelbourne(exam.resultsAt)))}
                </Typography>
              )}
              {exam.resultsAt &&
                new Date(exam.resultsAt) <= now &&
                exam.components.some((component) => component.toMark > 0) && (
                  <Alert severity="warning">{MOCK_MARKING.overdue}</Alert>
                )}
              {exam.components.map((component) => (
                <Paper key={component.id} variant="outlined" sx={{ p: 2 }}>
                  <Stack
                    direction="row"
                    spacing={2}
                    sx={{ justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <Stack sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                      <Typography component="h3" sx={{ fontWeight: 700 }}>
                        {component.title}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {MOCK_MARKING.toMark(component.toMark)}
                        {MOCK_MARKING.separator}
                        {MOCK_MARKING.marked(component.marked)}
                      </Typography>
                    </Stack>
                    <Button
                      variant={component.toMark > 0 ? 'contained' : 'outlined'}
                      component={RouterLink}
                      to={markingComponentPath(component.id)}
                      aria-label={MOCK_MARKING.openFor(component.title)}
                    >
                      {MOCK_MARKING.open}
                    </Button>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          </SectionCard>
        ))}
      </Stack>
    </>
  );
}
