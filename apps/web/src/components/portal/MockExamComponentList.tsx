// The components of a mock test, for admins: order, time, weighting and how many questions each
// has. A draft can add, change, reorder and remove them; a released one only shows them.

import AddIcon from '@mui/icons-material/Add';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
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
import { Link as RouterLink } from 'react-router';

import { MOCK_COMPONENTS, adminMockComponentPath } from '@/constants';
import { totalWeight } from '@/lib/mock-exams';
import { usePortalAction } from '@/lib/use-portal-action';
import { deleteMockTest, moveMockComponent, splitMockWeights } from '@/services';
import type { MockExamComponent } from '@/services';

import { ConfirmDialog } from './ConfirmDialog';
import { MockComponentDialog } from './MockComponentDialog';
import { SectionCard } from './Panels';

type MockExamComponentListProps = {
  examId: string;
  components: MockExamComponent[];
  editable: boolean;
  onChanged: () => void;
};

export function MockExamComponentList({
  examId,
  components,
  editable,
  onChanged,
}: MockExamComponentListProps) {
  const [editing, setEditing] = useState<MockExamComponent | 'new' | null>(null);
  const [removing, setRemoving] = useState<MockExamComponent | null>(null);
  const action = usePortalAction();
  const columns = MOCK_COMPONENTS.columns;

  async function run(step: Parameters<typeof action.run>[0]) {
    if (await action.run(step)) onChanged();
  }

  async function confirmRemove() {
    if (!removing) return;
    // A component is a mock_tests row, so removing it (and its figures) is a test's delete.
    await run(() => deleteMockTest(removing.id));
    setRemoving(null);
  }

  return (
    <SectionCard
      title={MOCK_COMPONENTS.heading}
      action={
        <Typography color="textSecondary">
          {MOCK_COMPONENTS.total(totalWeight(components))}
        </Typography>
      }
    >
      <Stack spacing={2}>
        {action.error && <Alert severity="error">{action.error}</Alert>}
        {components.length === 0 ? (
          <Typography color="textSecondary">{MOCK_COMPONENTS.empty}</Typography>
        ) : (
          <TableContainer component={Paper} variant="outlined">
            <Table size="small" aria-label={MOCK_COMPONENTS.tableLabel}>
              <TableHead>
                <TableRow>
                  <TableCell>{columns.name}</TableCell>
                  <TableCell align="right">{columns.time}</TableCell>
                  <TableCell align="right">{columns.weight}</TableCell>
                  <TableCell align="right">{columns.passMark}</TableCell>
                  <TableCell align="right">{columns.questions}</TableCell>
                  {editable && <TableCell>{columns.order}</TableCell>}
                  {editable && <TableCell />}
                </TableRow>
              </TableHead>
              <TableBody>
                {components.map((component, index) => (
                  <TableRow key={component.id}>
                    <TableCell sx={{ fontWeight: 700, minWidth: 160 }}>
                      <Link
                        component={RouterLink}
                        to={adminMockComponentPath(examId, component.id)}
                      >
                        {component.title}
                      </Link>
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      {component.timeLimitMinutes === null
                        ? MOCK_COMPONENTS.noValue
                        : MOCK_COMPONENTS.minutes(component.timeLimitMinutes)}
                    </TableCell>
                    <TableCell align="right">{MOCK_COMPONENTS.percent(component.weight)}</TableCell>
                    <TableCell align="right">
                      {component.passMark === null
                        ? MOCK_COMPONENTS.noValue
                        : MOCK_COMPONENTS.percent(component.passMark)}
                    </TableCell>
                    <TableCell align="right">{component.questionCount}</TableCell>
                    {editable && (
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        <IconButton
                          aria-label={MOCK_COMPONENTS.moveUp(component.title)}
                          disabled={index === 0 || action.busy}
                          onClick={() => run(() => moveMockComponent(component.id, -1))}
                        >
                          <ArrowUpwardIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          aria-label={MOCK_COMPONENTS.moveDown(component.title)}
                          disabled={index === components.length - 1 || action.busy}
                          onClick={() => run(() => moveMockComponent(component.id, 1))}
                        >
                          <ArrowDownwardIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    )}
                    {editable && (
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Button
                          size="small"
                          aria-label={MOCK_COMPONENTS.editFor(component.title)}
                          onClick={() => setEditing(component)}
                        >
                          {MOCK_COMPONENTS.edit}
                        </Button>
                        <Button
                          size="small"
                          color="error"
                          aria-label={MOCK_COMPONENTS.removeFor(component.title)}
                          onClick={() => setRemoving(component)}
                        >
                          {MOCK_COMPONENTS.remove}
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {editable && (
          <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
            <Button variant="outlined" startIcon={<AddIcon />} onClick={() => setEditing('new')}>
              {MOCK_COMPONENTS.add}
            </Button>
            {components.length > 0 && (
              <Button disabled={action.busy} onClick={() => run(() => splitMockWeights(examId))}>
                {MOCK_COMPONENTS.splitEvenly}
              </Button>
            )}
          </Stack>
        )}
      </Stack>

      {editing && (
        <MockComponentDialog
          examId={examId}
          existing={editing === 'new' ? null : editing}
          onSaved={() => {
            setEditing(null);
            onChanged();
          }}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={removing !== null}
        title={MOCK_COMPONENTS.confirmRemoveTitle}
        text={MOCK_COMPONENTS.confirmRemoveText(removing?.title ?? '')}
        confirmLabel={MOCK_COMPONENTS.remove}
        destructive
        busy={action.busy}
        onConfirm={confirmRemove}
        onClose={() => setRemoving(null)}
      />
    </SectionCard>
  );
}
