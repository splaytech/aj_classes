// A student's file hand-in (item 2, AC-2.3, AC-2.6): their files, then Hand in, which asks
// first and needs at least one file. Handing in locks the files (the database refuses changes).
// Online work gets the same files card next to its answers (OnlineWorkForm). In both, Hand in
// waits while a file is uploading or being removed, so nothing is left behind half-way.

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import { SOLVE_PAGE, WORK_FILES } from '@/constants';
import type { FamilyStatus } from '@/constants';
import { usePortalAction } from '@/lib/use-portal-action';
import {
  addMyWorkFile,
  removeMyUnfinishedUpload,
  removeMyWorkFile,
  submitMyAssignment,
} from '@/services';
import type { FamilyAssignmentView } from '@/services';

import { ConfirmDialog } from './ConfirmDialog';
import { FilesCard } from './FilesCard';
import { SolveForm } from './SolveForm';

type FileHandInFormProps = {
  view: FamilyAssignmentView;
  onChanged: () => void;
  onHandedIn: (status: FamilyStatus) => void;
};

export function FileHandInForm({ view, onChanged, onHandedIn }: FileHandInFormProps) {
  const submitAction = usePortalAction();
  const [confirming, setConfirming] = useState(false);
  const [filesBusy, setFilesBusy] = useState(false);
  const hasFiles = view.files.length > 0;

  async function handIn() {
    setConfirming(false);
    let status: FamilyStatus | null = null;
    const done = await submitAction.run(async () => {
      const result = await submitMyAssignment(view.id);
      if (result.ok) status = result.data;
      return result;
    });
    if (done && status) onHandedIn(status);
  }

  return (
    <Stack spacing={3}>
      <MyFilesCard
        view={view}
        onChanged={onChanged}
        onBusyChange={setFilesBusy}
        emptyText={WORK_FILES.noFilesYet}
      />

      {submitAction.error && <Alert severity="error">{submitAction.error}</Alert>}
      <Box>
        <Button
          variant="contained"
          size="large"
          disabled={!hasFiles || filesBusy || submitAction.busy}
          onClick={() => setConfirming(true)}
        >
          {submitAction.busy ? SOLVE_PAGE.submitting : SOLVE_PAGE.submit}
        </Button>
        {!hasFiles && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {WORK_FILES.needsOneFile}
          </Typography>
        )}
      </Box>

      <ConfirmDialog
        open={confirming}
        title={SOLVE_PAGE.confirmSubmitTitle}
        text={WORK_FILES.confirmHandInText(view.files.length)}
        confirmLabel={SOLVE_PAGE.submit}
        busy={submitAction.busy}
        onConfirm={() => void handIn()}
        onClose={() => setConfirming(false)}
      />
    </Stack>
  );
}

type OnlineWorkFormProps = {
  view: FamilyAssignmentView;
  onChanged: () => void;
  onHandedIn: (status: FamilyStatus) => void;
};

/** Online work still to do: optional files, then the answers and Hand in. */
export function OnlineWorkForm({ view, onChanged, onHandedIn }: OnlineWorkFormProps) {
  const [filesBusy, setFilesBusy] = useState(false);
  return (
    <>
      <MyFilesCard
        view={view}
        onChanged={onChanged}
        onBusyChange={setFilesBusy}
        emptyText={WORK_FILES.noFilesYet}
      />
      <SolveForm view={view} onHandedIn={onHandedIn} filesBusy={filesBusy} />
    </>
  );
}

type MyFilesCardProps = {
  view: FamilyAssignmentView;
  emptyText: string;
  onChanged: () => void;
  onBusyChange?: (busy: boolean) => void;
};

/** The student's own files while the work is still to do: add, remove, finish stuck uploads. */
export function MyFilesCard({ view, emptyText, onChanged, onBusyChange }: MyFilesCardProps) {
  return (
    <FilesCard
      title={WORK_FILES.myFilesHeading}
      files={view.files}
      unfinished={view.unfinishedUploads}
      emptyText={emptyText}
      onAdd={(file) => addMyWorkFile(view.id, view.studentId, file)}
      onRemove={removeMyWorkFile}
      onRemoveUnfinished={removeMyUnfinishedUpload}
      onChanged={onChanged}
      onBusyChange={onBusyChange}
    />
  );
}
