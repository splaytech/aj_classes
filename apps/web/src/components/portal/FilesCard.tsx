// The files on an assignment (item 2, 03-design §2.7): tutor attachments, or a student's files.
// Every file shows its name (as plain text), size and Download. When editable, picked files are
// checked and shrunk first (lib/work-files.ts), then uploaded one at a time, each showing
// "Uploading…", "Uploaded", or the problem with Try again.

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';

import { PORTAL_ERRORS, WORK_FILE_LIMITS, WORK_FILES } from '@/constants';
import { usePortalAction } from '@/lib/use-portal-action';
import { formatFileSize, prepareWorkFile } from '@/lib/work-files';
import type { FileTotals } from '@/lib/work-files';
import { getFileDownloadUrl } from '@/services';
import type { AssignmentFile, PreparedFile, Result, UnfinishedUpload } from '@/services';

import { ConfirmDialog } from './ConfirmDialog';
import { SectionCard } from './Panels';

type FilesCardProps = {
  title: string;
  files: AssignmentFile[];
  emptyText: string;
  /** The student's own uploads that never got registered. */
  unfinished?: UnfinishedUpload[];
  /** Defaults to the listed files (and unfinished uploads, which use a slot until removed). */
  existingTotals?: FileTotals;
  /** Present: files can be added. */
  onAdd?: (file: PreparedFile) => Promise<Result<AssignmentFile>>;
  onRemove?: (file: AssignmentFile) => Promise<Result>;
  onRemoveUnfinished?: (upload: UnfinishedUpload) => Promise<Result>;
  /** The page reloads its data (needed only when files can be added or removed). */
  onChanged?: () => void;
  /** Told when an upload or a removal starts and finishes, so the page holds back Hand in. */
  onBusyChange?: (busy: boolean) => void;
};

/** A file picked in this visit that isn't in the list yet. */
type PendingFile = {
  key: string;
  name: string;
  state:
    | { kind: 'preparing' }
    | { kind: 'refused'; message: string }
    | { kind: 'uploading' }
    | { kind: 'failed'; message: string; file: PreparedFile }
    | { kind: 'uploaded'; fileId: string };
};

type RemoveTarget =
  { kind: 'file'; file: AssignmentFile } | { kind: 'unfinished'; upload: UnfinishedUpload };

function defaultTotals(files: AssignmentFile[], unfinished: UnfinishedUpload[]): FileTotals {
  return {
    count: files.length + unfinished.length,
    totalBytes: files.reduce((sum, file) => sum + file.size, 0),
  };
}

export function FilesCard({
  title,
  files,
  emptyText,
  unfinished = [],
  existingTotals,
  onAdd,
  onRemove,
  onRemoveUnfinished,
  onChanged,
  onBusyChange,
}: FilesCardProps) {
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<RemoveTarget | null>(null);
  const removeAction = usePortalAction();
  // Busy until the object itself is gone, not just its row (review-5 round 2, finding 4).
  const working = busy || removeAction.busy;
  useEffect(() => {
    onBusyChange?.(working);
  }, [working, onBusyChange]);
  const downloadAction = usePortalAction();

  const listedIds = new Set(files.map((file) => file.id));
  const uploadedIds = new Set(
    pending.flatMap((item) => (item.state.kind === 'uploaded' ? [item.state.fileId] : [])),
  );
  // An uploaded file shows as a normal row once the page has reloaded the list.
  const waiting = pending.filter(
    (item) => !(item.state.kind === 'uploaded' && listedIds.has(item.state.fileId)),
  );
  const isEmpty = files.length === 0 && unfinished.length === 0 && waiting.length === 0;

  function setState(key: string, state: PendingFile['state']) {
    setPending((current) => current.map((item) => (item.key === key ? { ...item, state } : item)));
  }

  /** Uploads one prepared file. True when it was added. */
  async function upload(key: string, file: PreparedFile): Promise<boolean> {
    if (!onAdd) return false;
    setState(key, { kind: 'uploading' });
    const result = await onAdd(file);
    if (!result.ok) {
      setState(key, { kind: 'failed', message: PORTAL_ERRORS[result.error], file });
      return false;
    }
    setState(key, { kind: 'uploaded', fileId: result.data.id });
    onChanged?.();
    return true;
  }

  async function addPicked(picked: File[]) {
    const batch = picked.map((file) => ({ key: crypto.randomUUID(), file }));
    setPending((current) => [
      ...current.filter((item) => item.state.kind !== 'refused'),
      ...batch.map(({ key, file }) => ({
        key,
        name: file.name,
        state: { kind: 'preparing' } as const,
      })),
    ]);
    setBusy(true);

    // One at a time, counting what this batch has added so far against the limits.
    let totals = existingTotals ?? defaultTotals(files, unfinished);
    for (const { key, file } of batch) {
      const prepared = await prepareWorkFile(file, totals);
      if (!prepared.ok) {
        setState(key, { kind: 'refused', message: prepared.message });
        continue;
      }
      if (await upload(key, prepared.file)) {
        totals = {
          count: totals.count + 1,
          totalBytes: totals.totalBytes + prepared.file.blob.size,
        };
      }
    }
    setBusy(false);
  }

  function handlePick(event: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = ''; // so picking the same file again still counts as a change
    if (picked.length > 0) void addPicked(picked);
  }

  async function retry(key: string, file: PreparedFile) {
    setBusy(true);
    await upload(key, file);
    setBusy(false);
  }

  async function download(file: AssignmentFile) {
    await downloadAction.run(async () => {
      const link = await getFileDownloadUrl(file.path, file.name, file.mimeType);
      if (link.ok) window.location.assign(link.data); // the link itself is never shown
      return link;
    });
  }

  async function confirmRemove() {
    if (!removing) return;
    const request =
      removing.kind === 'file' ? onRemove?.(removing.file) : onRemoveUnfinished?.(removing.upload);
    if (!request) return;
    const removed = await removeAction.run(() => request);
    if (removed && removing.kind === 'file') forgetUploaded(removing.file.id);
    setRemoving(null);
    if (removed) onChanged?.();
  }

  /**
   * Drops this visit's "Uploaded" entry for a file that's now removed. Otherwise it shows again
   * as a ghost row once the reloaded list no longer has the file (BUG-12).
   */
  function forgetUploaded(fileId: string) {
    setPending((current) =>
      current.filter((item) => !(item.state.kind === 'uploaded' && item.state.fileId === fileId)),
    );
  }

  const removingName = removing?.kind === 'file' ? removing.file.name : WORK_FILES.unfinishedName;

  return (
    <SectionCard title={title}>
      {downloadAction.error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {downloadAction.error}
        </Alert>
      )}
      {removeAction.error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {removeAction.error}
        </Alert>
      )}

      {isEmpty ? (
        <Typography color="text.secondary">{emptyText}</Typography>
      ) : (
        <Stack component="ul" spacing={1} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {files.map((file) => (
            <FileRow
              key={file.id}
              name={file.name}
              detail={formatFileSize(file.size)}
              status={uploadedIds.has(file.id) ? WORK_FILES.uploaded : ''}
            >
              <Button
                size="small"
                aria-label={WORK_FILES.downloadFile(file.name)}
                disabled={downloadAction.busy}
                onClick={() => void download(file)}
              >
                {WORK_FILES.download}
              </Button>
              {onRemove && (
                <Button
                  size="small"
                  color="error"
                  aria-label={WORK_FILES.removeFile(file.name)}
                  disabled={busy}
                  onClick={() => setRemoving({ kind: 'file', file })}
                >
                  {WORK_FILES.remove}
                </Button>
              )}
            </FileRow>
          ))}
          {unfinished.map((upload) => (
            <FileRow
              key={upload.path}
              name={WORK_FILES.unfinishedName}
              detail={formatFileSize(upload.size)}
              status={WORK_FILES.unfinished}
            >
              {onRemoveUnfinished && (
                <Button
                  size="small"
                  color="error"
                  aria-label={WORK_FILES.removeFile(WORK_FILES.unfinishedName)}
                  disabled={busy}
                  onClick={() => setRemoving({ kind: 'unfinished', upload })}
                >
                  {WORK_FILES.remove}
                </Button>
              )}
            </FileRow>
          ))}
          {waiting.map((item) => (
            <PendingRow key={item.key} item={item} busy={busy} onRetry={retry} />
          ))}
        </Stack>
      )}

      {onAdd && (
        <Box sx={{ mt: 3 }}>
          {/* No `capture`: phones then offer both the camera and the photo library (AC-2.15). */}
          <Button variant="outlined" component="label" disabled={busy}>
            {WORK_FILES.add}
            <input
              hidden
              type="file"
              multiple
              accept={WORK_FILE_LIMITS.acceptAttribute}
              onChange={handlePick}
            />
          </Button>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {WORK_FILES.limitsHint}
          </Typography>
        </Box>
      )}

      <ConfirmDialog
        open={removing !== null}
        title={WORK_FILES.confirmRemoveTitle}
        text={WORK_FILES.confirmRemoveText(removingName)}
        confirmLabel={WORK_FILES.remove}
        destructive
        busy={removeAction.busy}
        onConfirm={() => void confirmRemove()}
        onClose={() => setRemoving(null)}
      />
    </SectionCard>
  );
}

type FileRowProps = { name: string; detail: string; status: string; children?: ReactNode };

function FileRow({ name, detail, status, children }: FileRowProps) {
  return (
    <Stack
      component="li"
      direction="row"
      spacing={1}
      useFlexGap
      sx={{ alignItems: 'center', flexWrap: 'wrap', py: 1 }}
    >
      {/* Plain text: React escapes it, so a name with HTML in it shows as text (AC-2.12). */}
      <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere', minWidth: 0 }}>
        {name}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {detail}
      </Typography>
      {status && (
        <Typography variant="body2" color="text.secondary" role="status">
          {status}
        </Typography>
      )}
      <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>{children}</Box>
    </Stack>
  );
}

type PendingRowProps = {
  item: PendingFile;
  busy: boolean;
  onRetry: (key: string, file: PreparedFile) => Promise<void>;
};

function PendingRow({ item, busy, onRetry }: PendingRowProps) {
  const { state } = item;
  const message =
    state.kind === 'refused' || state.kind === 'failed'
      ? state.message
      : state.kind === 'uploaded'
        ? WORK_FILES.uploaded
        : state.kind === 'uploading'
          ? WORK_FILES.uploading
          : WORK_FILES.preparing;
  const isProblem = state.kind === 'refused' || state.kind === 'failed';

  return (
    <Stack component="li" spacing={1} sx={{ py: 1 }}>
      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere', minWidth: 0 }}>
          {item.name}
        </Typography>
        {!isProblem && (
          <Typography variant="body2" color="text.secondary" role="status">
            {message}
          </Typography>
        )}
        {state.kind === 'failed' && (
          <Box sx={{ ml: 'auto' }}>
            <Button size="small" disabled={busy} onClick={() => void onRetry(item.key, state.file)}>
              {WORK_FILES.tryAgain}
            </Button>
          </Box>
        )}
      </Stack>
      {isProblem && (
        <Alert severity="error" role="alert">
          {message}
        </Alert>
      )}
    </Stack>
  );
}
