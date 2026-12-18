// Parent home (R3b stories FP1, FP3): each linked child with their classes, work to do and
// average mark, and, until it's recorded, a prompt to allow the child their own account.

import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Receipt } from 'lucide-react';
import { useState } from 'react';
import { Link as RouterLink, useLoaderData, useRevalidator } from 'react-router';

import {
  ConfirmDialog,
  ContactTile,
  DashboardGrid,
  LoadError,
  MockTestsLinkCard,
  PageHeader,
  PayTile,
  QuickTile,
  SectionCard,
  TileGrid,
} from '@/components/portal';
import {
  BUSINESS,
  CLOCK,
  DASHBOARD,
  PARENT_HOME,
  PORTAL_SEO,
  PROGRESS_TEXT,
  parentChildPath,
} from '@/constants';
import { familyProgress } from '@/lib/family-progress';
import type { FamilyProgress } from '@/lib/family-progress';
import { firstName, initials, studentYearLabel } from '@/lib/labels';
import { buildPortalMeta } from '@/lib/seo';
import { usePortalAction } from '@/lib/use-portal-action';
import { giveConsent, listChildAssignments, listMyChildren } from '@/services';
import type { Child, FamilyAssignment, Result } from '@/services';

import { usePortalAccess } from './member-layout';

type ChildSummary = { child: Child; assignments: FamilyAssignment[] };

export function meta() {
  return buildPortalMeta(PORTAL_SEO.parent);
}

// Access (parent) is checked by the parent layout; the database returns only their children.
export async function clientLoader(): Promise<Result<ChildSummary[]>> {
  const children = await listMyChildren();
  if (!children.ok) return children;

  const lists = await Promise.all(children.data.map((child) => listChildAssignments(child.id)));
  return {
    ok: true,
    data: children.data.map((child, index) => {
      const list = lists[index];
      return { child, assignments: list?.ok ? list.data : [] };
    }),
  };
}

export default function ParentHomePage() {
  const loaded = useLoaderData<typeof clientLoader>();
  const access = usePortalAccess();
  const revalidator = useRevalidator();
  const action = usePortalAction();
  const [confirming, setConfirming] = useState<Child | null>(null);

  if (!loaded.ok) return <LoadError error={loaded.error} />;
  const summaries = loaded.data.map((summary) => ({
    ...summary,
    progress: familyProgress(summary.assignments),
  }));
  const busyChildren = summaries.filter((summary) => summary.progress.toDo > 0);
  const waiting = summaries.filter((summary) => !summary.child.consentRecordedAt);
  const consent = PARENT_HOME.consent;
  const { invoices } = PARENT_HOME;

  async function handleConsent(child: Child) {
    const given = await action.run(() => giveConsent(child.id), consent.done);
    setConfirming(null);
    if (given) void revalidator.revalidate();
  }

  return (
    <>
      <PageHeader
        title={PARENT_HOME.greeting(firstName(access.profile?.fullName ?? ''))}
        intro={PARENT_HOME.intro}
      />
      <Stack spacing={2} sx={{ mb: action.notice || action.error ? 3 : 0 }}>
        {action.notice && <Alert severity="success">{action.notice}</Alert>}
        {action.error && <Alert severity="error">{action.error}</Alert>}
      </Stack>
      <DashboardGrid
        first={
          <>
            {loaded.data.length === 0 ? (
              <Alert severity="info">{PARENT_HOME.empty}</Alert>
            ) : (
              <SectionCard title={DASHBOARD.attention} highlight>
                {busyChildren.length + waiting.length === 0 ? (
                  <Typography color="textSecondary">{DASHBOARD.nothingToDo}</Typography>
                ) : (
                  <Stack spacing={2}>
                    {busyChildren.map(({ child, progress }) => (
                      <Stack
                        key={child.id}
                        direction="row"
                        spacing={2}
                        sx={{ alignItems: 'center', justifyContent: 'space-between' }}
                      >
                        <Typography>{DASHBOARD.workToDo(child.fullName, progress.toDo)}</Typography>
                        <Button
                          variant="outlined"
                          component={RouterLink}
                          to={parentChildPath(child.id)}
                          aria-label={DASHBOARD.viewWorkLabel(child.fullName)}
                        >
                          {DASHBOARD.viewWork}
                        </Button>
                      </Stack>
                    ))}
                    {waiting.map(({ child }) => (
                      <Alert
                        key={child.id}
                        severity="info"
                        action={
                          <Button
                            color="inherit"
                            disabled={action.busy}
                            onClick={() => setConfirming(child)}
                          >
                            {consent.allow}
                          </Button>
                        }
                      >
                        <AlertTitle>{consent.heading(child.fullName)}</AlertTitle>
                        {consent.text(child.fullName)}
                      </Alert>
                    ))}
                  </Stack>
                )}
              </SectionCard>
            )}
            {summaries.map(({ child, progress }) => (
              <ChildCard key={child.id} child={child} progress={progress} />
            ))}
          </>
        }
        side={
          <>
            <MockTestsLinkCard area="parent" />
            <TileGrid label={DASHBOARD.quickLinks}>
              <PayTile />
              {BUSINESS.invoicePortalUrl && (
                <QuickTile
                  icon={Receipt}
                  label={invoices.heading}
                  href={BUSINESS.invoicePortalUrl}
                  ariaLabel={`${invoices.open} ${invoices.newTab}`}
                  newTab
                  wide
                />
              )}
              <ContactTile />
            </TileGrid>
          </>
        }
      />
      <ConfirmDialog
        open={confirming !== null}
        title={consent.confirmTitle(confirming?.fullName ?? '')}
        text={consent.confirmText(confirming?.fullName ?? '')}
        confirmLabel={consent.allow}
        busy={action.busy}
        onConfirm={() => confirming && void handleConsent(confirming)}
        onClose={() => setConfirming(null)}
      />
    </>
  );
}

function ChildCard({ child, progress }: { child: Child; progress: FamilyProgress }) {
  const classes =
    child.classNames.length > 0
      ? child.classNames.join(CLOCK.listSeparator)
      : PARENT_HOME.notInClass;

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
        >
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Avatar
              aria-hidden="true"
              sx={{ bgcolor: 'var(--color-secondary)', color: 'var(--color-text-emphasis)' }}
            >
              {initials(child.fullName)}
            </Avatar>
            <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
                {child.fullName}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                {studentYearLabel(child.yearLevel)}
                {CLOCK.listSeparator}
                {classes}
              </Typography>
            </Box>
          </Stack>
          <Button
            variant="contained"
            component={RouterLink}
            to={parentChildPath(child.id)}
            sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
          >
            {PARENT_HOME.view}
          </Button>
        </Stack>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 2 }}>
          <Chip
            size="small"
            color={progress.toDo > 0 ? 'warning' : 'default'}
            variant="outlined"
            label={PARENT_HOME.toDo(progress.toDo)}
          />
          <Chip
            size="small"
            variant="outlined"
            label={
              progress.averagePercent === null
                ? PROGRESS_TEXT.noMarks
                : PARENT_HOME.average(progress.averagePercent)
            }
          />
          <Chip
            size="small"
            variant="outlined"
            label={PARENT_HOME.accountStatus[child.accountStatus]}
          />
        </Stack>
      </CardContent>
    </Card>
  );
}
