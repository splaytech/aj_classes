// Admin → Users (open sign-up, 03 §7.8): people who signed up on the website, newest first, the
// sign-up switch, and Deactivate / Reactivate. Linking a user to a child is on the student's page.
// It also lists account deletion requests, from every role, so none is missed.

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useLoaderData, useRevalidator } from 'react-router';

import {
  AccountStatusChip,
  ConfirmDialog,
  LoadError,
  PageHeader,
  SectionCard,
} from '@/components/portal';
import { PORTAL_ERRORS, PORTAL_SEO, ROLE_LABELS, USERS_PAGE } from '@/constants';
import { formatDate } from '@/lib/format';
import { buildPortalMeta } from '@/lib/seo';
import {
  getSignUpStatus,
  listDeletionRequests,
  listUsers,
  setAccountActive,
  setSignUpOpen,
} from '@/services';
import type { DeletionRequest, SignedUpUser } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.adminUsers);
}

// Access (admin) is checked by the admin layout. Busy counts as open here: showing the daily cap
// is deferred (D10).
export async function clientLoader() {
  const users = await listUsers();
  // Someone who isn't an admin with two-step sends no further request (staff-client.ts).
  if (!users.ok) return { users, signUpOpen: null, deletionRequests: null };
  const [status, requests] = await Promise.all([getSignUpStatus(), listDeletionRequests()]);
  // null: it couldn't be read, so the page says so rather than guess (Tester 6a bug 2).
  return {
    users,
    signUpOpen: status.ok ? status.data !== 'closed' : null,
    deletionRequests: requests.ok ? requests.data : null,
  };
}

type Pending = { kind: 'switch' } | { kind: 'active'; user: SignedUpUser };

export default function AdminUsersPage() {
  const { users, signUpOpen, deletionRequests } = useLoaderData<typeof clientLoader>();
  const revalidator = useRevalidator();
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  if (!users.ok) return <LoadError error={users.error} />;

  async function confirm() {
    if (!pending || (pending.kind === 'switch' && signUpOpen === null)) return;
    setBusy(true);
    setError('');
    const result =
      pending.kind === 'switch'
        ? await setSignUpOpen(!signUpOpen)
        : await setAccountActive(pending.user.id, !pending.user.isActive);
    setBusy(false);
    setPending(null);
    if (!result.ok) {
      setError(PORTAL_ERRORS[result.error]);
      return;
    }
    setNotice(noticeFor(pending, signUpOpen === true));
    revalidator.revalidate();
  }

  return (
    <>
      <PageHeader title={USERS_PAGE.heading} intro={USERS_PAGE.intro} />

      {notice && (
        <Alert severity="success" sx={{ mb: 4 }} onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 4 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Box sx={{ mb: 4 }}>
        <DeletionRequests requests={deletionRequests} onRetry={() => revalidator.revalidate()} />
      </Box>

      <SectionCard title={USERS_PAGE.switch.heading}>
        {signUpOpen === null ? (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ alignItems: { sm: 'center' } }}
          >
            <Typography>{USERS_PAGE.switch.unknown}</Typography>
            <Button variant="outlined" onClick={() => revalidator.revalidate()}>
              {USERS_PAGE.switch.retry}
            </Button>
          </Stack>
        ) : (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ alignItems: { sm: 'center' } }}
          >
            <Typography>
              {signUpOpen ? USERS_PAGE.switch.open : USERS_PAGE.switch.closed}
            </Typography>
            <Button variant="outlined" onClick={() => setPending({ kind: 'switch' })}>
              {signUpOpen ? USERS_PAGE.switch.close : USERS_PAGE.switch.reopen}
            </Button>
          </Stack>
        )}
      </SectionCard>

      <TableContainer component={Paper} variant="outlined" sx={{ mt: 4 }}>
        <Table size="small" aria-label={USERS_PAGE.heading}>
          <TableHead>
            <TableRow>
              <TableCell>{USERS_PAGE.columns.name}</TableCell>
              <TableCell>{USERS_PAGE.columns.email}</TableCell>
              <TableCell>{USERS_PAGE.columns.role}</TableCell>
              <TableCell>{USERS_PAGE.columns.signedUp}</TableCell>
              <TableCell>{USERS_PAGE.columns.how}</TableCell>
              <TableCell>{USERS_PAGE.columns.finished}</TableCell>
              <TableCell>{USERS_PAGE.columns.consents}</TableCell>
              <TableCell>{USERS_PAGE.columns.status}</TableCell>
              <TableCell>{USERS_PAGE.columns.action}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.data.map((user) => (
              <TableRow key={user.id} hover>
                <TableCell sx={{ fontWeight: 700 }}>{user.fullName || user.email}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>{USERS_PAGE.roles[user.role]}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  {USERS_PAGE.signedUpOn(formatDate(user.signedUpAt))}
                </TableCell>
                <TableCell>{USERS_PAGE.how[user.signedUpWith]}</TableCell>
                <TableCell>
                  {user.finished ? USERS_PAGE.finished.yes : USERS_PAGE.finished.no}
                </TableCell>
                <TableCell>{USERS_PAGE.consent[user.consent]}</TableCell>
                <TableCell>
                  <AccountStatusChip status={user.isActive ? 'active' : 'deactivated'} />
                </TableCell>
                <TableCell>
                  <Button size="small" onClick={() => setPending({ kind: 'active', user })}>
                    {user.isActive ? USERS_PAGE.deactivate : USERS_PAGE.reactivate}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {users.data.length === 0 && (
              <TableRow>
                <TableCell colSpan={9}>{USERS_PAGE.empty}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography color="textSecondary" sx={{ mt: 2 }}>
        {USERS_PAGE.hint}
      </Typography>

      {pending && (
        <ConfirmDialog
          open
          busy={busy}
          {...dialogFor(pending, signUpOpen === true)}
          onConfirm={confirm}
          onClose={() => setPending(null)}
        />
      )}
    </>
  );
}

// null: the list couldn't be read (never shown as "no one has asked").
function DeletionRequests({
  requests,
  onRetry,
}: {
  requests: DeletionRequest[] | null;
  onRetry: () => void;
}) {
  const words = USERS_PAGE.deletionRequests;
  return (
    <SectionCard title={words.heading}>
      <Typography color="textSecondary" sx={{ mb: 2 }}>
        {words.intro}
      </Typography>
      {requests === null && (
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ alignItems: { sm: 'center' } }}
        >
          <Typography>{words.unknown}</Typography>
          <Button variant="outlined" onClick={onRetry}>
            {words.retry}
          </Button>
        </Stack>
      )}
      {requests?.length === 0 && <Typography>{words.empty}</Typography>}
      {requests !== null && requests.length > 0 && <DeletionRequestsTable requests={requests} />}
    </SectionCard>
  );
}

function DeletionRequestsTable({ requests }: { requests: DeletionRequest[] }) {
  const words = USERS_PAGE.deletionRequests;
  return (
    <TableContainer>
      <Table size="small" aria-label={words.heading}>
        <TableHead>
          <TableRow>
            <TableCell>{words.columns.name}</TableCell>
            <TableCell>{words.columns.email}</TableCell>
            <TableCell>{words.columns.role}</TableCell>
            <TableCell>{words.columns.asked}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {requests.map((request) => (
            <TableRow key={request.id}>
              <TableCell sx={{ fontWeight: 700 }}>{request.fullName || request.email}</TableCell>
              <TableCell>{request.email}</TableCell>
              <TableCell>{ROLE_LABELS[request.role]}</TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(request.requestedAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function dialogFor(pending: Pending, signUpOpen: boolean) {
  if (pending.kind === 'switch') {
    const words = signUpOpen ? USERS_PAGE.switch.closeDialog : USERS_PAGE.switch.openDialog;
    return {
      title: words.title,
      text: words.text,
      confirmLabel: signUpOpen ? USERS_PAGE.switch.close : USERS_PAGE.switch.reopen,
      destructive: signUpOpen,
    };
  }
  const name = pending.user.fullName || pending.user.email;
  const words = pending.user.isActive ? USERS_PAGE.deactivateDialog : USERS_PAGE.reactivateDialog;
  return {
    title: words.title(name),
    text: words.text,
    confirmLabel: pending.user.isActive ? USERS_PAGE.deactivate : USERS_PAGE.reactivate,
    destructive: pending.user.isActive,
  };
}

function noticeFor(pending: Pending, signUpOpen: boolean): string {
  if (pending.kind === 'switch') {
    return signUpOpen ? USERS_PAGE.switch.closedNotice : USERS_PAGE.switch.openedNotice;
  }
  const name = pending.user.fullName || pending.user.email;
  return pending.user.isActive ? USERS_PAGE.deactivated(name) : USERS_PAGE.reactivated(name);
}
