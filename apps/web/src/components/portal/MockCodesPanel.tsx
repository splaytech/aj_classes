// Admin → a mock test's codes (docs/delivery/2026-12-03-mock-test-codes): make single-use codes for
// a test that needs one, see which are unused, used (by whom, when) or cancelled, copy the unused
// ones to hand out, and cancel one. The database checks every rule; this panel shows the result.

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import { MOCK_CODES, MOCK_TEST_LIMITS } from '@/constants';
import { formatDateTime } from '@/lib/format';
import { mockCodeState, validCodeCount } from '@/lib/mock-tests';
import { usePortalAction } from '@/lib/use-portal-action';
import { cancelMockCode, listMockCodes, makeMockCodes } from '@/services';
import type { MockCode, Result } from '@/services';

import { ConfirmDialog } from './ConfirmDialog';
import { SectionCard } from './Panels';

/** Where the codes come from: a single test's by default, or a mock test with components. */
export type MockCodesApi = {
  list: (testId: string) => Promise<Result<MockCode[]>>;
  make: (testId: string, count: number) => Promise<Result<number>>;
};

const TEST_CODES: MockCodesApi = {
  list: (testId) => listMockCodes(testId),
  make: (testId, count) => makeMockCodes(testId, count),
};

type MockCodesPanelProps = {
  testId: string;
  needsCode: boolean;
  isDraft: boolean;
  isClosed: boolean;
  /** Must be the same object on every render. */
  api?: MockCodesApi;
};

export function MockCodesPanel({
  testId,
  needsCode,
  isDraft,
  isClosed,
  api = TEST_CODES,
}: MockCodesPanelProps) {
  if (!needsCode) {
    return (
      <SectionCard title={MOCK_CODES.heading}>
        <Stack spacing={1}>
          <Typography>{MOCK_CODES.noCodeNeeded}</Typography>
          {isDraft && <Typography color="textSecondary">{MOCK_CODES.draftNoCodeHint}</Typography>}
        </Stack>
      </SectionCard>
    );
  }
  return <CodesList testId={testId} isClosed={isClosed} api={api} />;
}

type CodesListProps = { testId: string; isClosed: boolean; api: MockCodesApi };

function CodesList({ testId, isClosed, api }: CodesListProps) {
  const [codes, setCodes] = useState<MockCode[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [countText, setCountText] = useState('10');
  const [countError, setCountError] = useState(false);
  const [cancelling, setCancelling] = useState<MockCode | null>(null);
  // Bumped after each change, so the list loads again.
  const [version, setVersion] = useState(0);
  const action = usePortalAction();

  useEffect(() => {
    let current = true;
    void api.list(testId).then((result) => {
      if (!current) return;
      setLoadFailed(!result.ok);
      if (result.ok) setCodes(result.data);
    });
    return () => {
      current = false;
    };
  }, [api, testId, version]);

  function reload() {
    setVersion((value) => value + 1);
  }

  async function make(event: FormEvent) {
    event.preventDefault();
    const count = validCodeCount(countText);
    setCountError(count === null);
    if (count === null) return;
    let made = 0;
    const worked = await action.run(async () => {
      const result = await api.make(testId, count);
      if (result.ok) made = result.data;
      return result;
    });
    if (!worked) return;
    action.announce(MOCK_CODES.made(made));
    reload();
  }

  async function copyUnused() {
    const unused = (codes ?? []).filter((code) => mockCodeState(code) === 'unused');
    try {
      await navigator.clipboard.writeText(unused.map((code) => code.code).join('\n'));
      action.announce(MOCK_CODES.copied(unused.length));
    } catch {
      action.announce(MOCK_CODES.copyFailed);
    }
  }

  async function confirmCancel() {
    if (!cancelling) return;
    const worked = await action.run(() => cancelMockCode(cancelling.id), MOCK_CODES.cancelled);
    setCancelling(null);
    if (worked) reload();
  }

  const counts = { unused: 0, used: 0, cancelled: 0 };
  for (const code of codes ?? []) counts[mockCodeState(code)] += 1;

  return (
    <SectionCard title={MOCK_CODES.heading}>
      <Stack spacing={2}>
        <Typography>{MOCK_CODES.intro}</Typography>
        {isClosed && <Alert severity="info">{MOCK_CODES.closedNote}</Alert>}
        {action.notice && <Alert severity="success">{action.notice}</Alert>}
        {action.error && <Alert severity="error">{action.error}</Alert>}

        {!isClosed && (
          <Stack
            component="form"
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            noValidate
            onSubmit={make}
            sx={{ alignItems: { sm: 'flex-start' } }}
          >
            <TextField
              id="mock-code-count"
              label={MOCK_CODES.countLabel}
              type="number"
              value={countText}
              onChange={(event) => setCountText(event.target.value)}
              error={countError}
              helperText={countError ? MOCK_CODES.countError : undefined}
              slotProps={{
                htmlInput: {
                  min: MOCK_TEST_LIMITS.codesPerGoMin,
                  max: MOCK_TEST_LIMITS.codesPerGoMax,
                  step: 1,
                },
              }}
              sx={{ maxWidth: 200 }}
            />
            <Button type="submit" variant="contained" disabled={action.busy} sx={{ mt: { sm: 1 } }}>
              {action.busy ? MOCK_CODES.making : MOCK_CODES.make}
            </Button>
          </Stack>
        )}

        {loadFailed && <Alert severity="error">{MOCK_CODES.loadFailed}</Alert>}
        {codes !== null && codes.length === 0 && (
          <Typography color="textSecondary">{MOCK_CODES.none}</Typography>
        )}
        {codes !== null && codes.length > 0 && (
          <>
            <Stack
              direction="row"
              spacing={2}
              useFlexGap
              sx={{ alignItems: 'center', flexWrap: 'wrap' }}
            >
              <Typography sx={{ fontWeight: 700 }}>
                {MOCK_CODES.summary(counts.unused, counts.used, counts.cancelled)}
              </Typography>
              {counts.unused > 0 && (
                <Button variant="outlined" onClick={copyUnused}>
                  {MOCK_CODES.copyUnused}
                </Button>
              )}
            </Stack>
            <CodesTable codes={codes} busy={action.busy} onCancel={setCancelling} />
          </>
        )}
      </Stack>
      <ConfirmDialog
        open={cancelling !== null}
        title={MOCK_CODES.confirmCancelTitle}
        text={MOCK_CODES.confirmCancelText(cancelling?.code ?? '')}
        confirmLabel={MOCK_CODES.cancel}
        destructive
        busy={action.busy}
        onConfirm={confirmCancel}
        onClose={() => setCancelling(null)}
      />
    </SectionCard>
  );
}

type CodesTableProps = {
  codes: MockCode[];
  busy: boolean;
  onCancel: (code: MockCode) => void;
};

function CodesTable({ codes, busy, onCancel }: CodesTableProps) {
  const columns = MOCK_CODES.columns;
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small" aria-label={MOCK_CODES.tableLabel}>
        <TableHead>
          <TableRow>
            <TableCell>{columns.code}</TableCell>
            <TableCell>{columns.status}</TableCell>
            <TableCell>{columns.usedBy}</TableCell>
            <TableCell>{columns.when}</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {codes.map((code) => {
            const state = mockCodeState(code);
            return (
              <TableRow key={code.id}>
                <TableCell sx={{ fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                  {code.code}
                </TableCell>
                <TableCell>{MOCK_CODES.status[state]}</TableCell>
                <TableCell sx={{ overflowWrap: 'anywhere' }}>
                  {state === 'used' ? (code.usedByName ?? MOCK_CODES.nameNotSet) : ''}
                </TableCell>
                <TableCell>{formatDateTime(code.usedAt ?? code.cancelledAt)}</TableCell>
                <TableCell align="right">
                  {state === 'unused' && (
                    <Button
                      size="small"
                      color="error"
                      disabled={busy}
                      aria-label={MOCK_CODES.cancelFor(code.code)}
                      onClick={() => onCancel(code)}
                    >
                      {MOCK_CODES.cancel}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
