// Create or change a draft mock test with components, and change the dates of a released one
// (stories A1 and A5). The database enforces what may still change; these only send it.

import Box from '@mui/material/Box';
import DialogContentText from '@mui/material/DialogContentText';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import { useState } from 'react';

import {
  MOCK_EXAM_DIALOG,
  MOCK_EXAM_VALIDATION,
  MOCK_TEST_DIALOG,
  MOCK_TEST_LIMITS,
  MOCK_VALIDATION,
  mockTestTypeRule,
} from '@/constants';
import { EMPTY_MOCK_TAGS } from '@/lib/mock-tests';
import { usePortalAction } from '@/lib/use-portal-action';
import { createMockExam, updateMockExam, updateMockExamDates } from '@/services';
import type { MockExamDraftView, MockTags } from '@/services';

import { FormDialog } from './FormDialog';
import { MockDateTimeField } from './MockDateTimeField';
import { MockTagFields } from './MockTagFields';
import { useMockExamDates } from './use-mock-exam-dates';

type ExamDates = ReturnType<typeof useMockExamDates>;

const NO_DATES = { opensAt: null, closesAt: null, resultsAt: null };

type DateFieldsProps = { dates: ExamDates; openEnded: boolean; opensFixed?: boolean };

function DateFields({ dates, openEnded, opensFixed }: DateFieldsProps) {
  return (
    <>
      <MockDateTimeField
        label={MOCK_EXAM_DIALOG.opensLabel}
        value={dates.values.opensAt}
        onChange={(value) => dates.set('opensAt', value)}
        inputRef={dates.refs.opensAt}
        error={dates.errors.opensAt}
        disabled={opensFixed}
      />
      <MockDateTimeField
        label={MOCK_EXAM_DIALOG.closesLabel}
        value={dates.values.closesAt}
        onChange={(value) => dates.set('closesAt', value)}
        inputRef={dates.refs.closesAt}
        error={dates.errors.closesAt}
        hint={openEnded ? MOCK_EXAM_DIALOG.openEndedClosesHint : undefined}
      />
      {!openEnded && (
        <MockDateTimeField
          label={MOCK_EXAM_DIALOG.resultsLabel}
          value={dates.values.resultsAt}
          onChange={(value) => dates.set('resultsAt', value)}
          inputRef={dates.refs.resultsAt}
          error={dates.errors.resultsAt}
          hint={MOCK_EXAM_DIALOG.resultsHint}
        />
      )}
    </>
  );
}

type MockExamDialogProps = {
  /** The draft being changed; null creates one. */
  existing: MockExamDraftView | null;
  onSaved: (examId: string) => void;
  onClose: () => void;
};

export function MockExamDialog({ existing, onSaved, onClose }: MockExamDialogProps) {
  const [title, setTitle] = useState(existing?.title ?? '');
  const [instructions, setInstructions] = useState(existing?.instructions ?? '');
  const [needsCode, setNeedsCode] = useState(existing?.needsCode ?? true);
  const [tags, setTags] = useState<MockTags>(existing?.tags ?? EMPTY_MOCK_TAGS);
  const [titleError, setTitleError] = useState(false);
  const dates = useMockExamDates(existing ?? NO_DATES);
  const action = usePortalAction();

  async function handleSubmit() {
    const length = title.trim().length;
    const badTitle = length < MOCK_TEST_LIMITS.titleMin || length > MOCK_TEST_LIMITS.titleMax;
    setTitleError(badTitle);
    const read = dates.read();
    if (badTitle || !read) return;
    const input = { title, instructions, needsCode, tags, ...read };

    let savedId = existing?.id ?? '';
    const saved = await action.run(async () => {
      if (existing) return updateMockExam(existing.id, input);
      const result = await createMockExam(input);
      if (result.ok) savedId = result.data.id;
      return result;
    });
    if (saved) onSaved(savedId);
  }

  return (
    <FormDialog
      open
      title={existing ? MOCK_EXAM_DIALOG.editHeading : MOCK_EXAM_DIALOG.newHeading}
      submitLabel={existing ? MOCK_EXAM_DIALOG.save : MOCK_EXAM_DIALOG.create}
      busyLabel={existing ? MOCK_EXAM_DIALOG.saving : MOCK_EXAM_DIALOG.creating}
      busy={action.busy}
      error={action.error}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <TextField
        label={MOCK_EXAM_DIALOG.titleLabel}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        error={titleError}
        helperText={titleError ? MOCK_EXAM_VALIDATION.title : undefined}
        slotProps={{ htmlInput: { maxLength: MOCK_TEST_LIMITS.titleMax } }}
        required
      />
      <TextField
        label={MOCK_EXAM_DIALOG.instructionsLabel}
        value={instructions}
        onChange={(event) => setInstructions(event.target.value)}
        helperText={MOCK_TEST_DIALOG.instructionsHint}
        slotProps={{ htmlInput: { maxLength: MOCK_TEST_LIMITS.instructionsMax } }}
        multiline
        minRows={3}
      />
      <MockTagFields value={tags} errors={{}} canClear disabled={action.busy} onChange={setTags} />
      <DateFields dates={dates} openEnded={mockTestTypeRule(tags.stream).openEnded} />
      <Box>
        <FormControlLabel
          control={
            <Switch
              id="mock-exam-needs-code"
              checked={needsCode}
              onChange={(event) => setNeedsCode(event.target.checked)}
              slotProps={{ input: { 'aria-describedby': 'mock-exam-needs-code-hint' } }}
            />
          }
          label={MOCK_EXAM_DIALOG.needsCodeLabel}
        />
        <FormHelperText id="mock-exam-needs-code-hint">
          {MOCK_EXAM_DIALOG.needsCodeHint}
        </FormHelperText>
      </Box>
    </FormDialog>
  );
}

type MockExamDatesDialogProps = {
  exam: MockExamDraftView;
  onSaved: () => void;
  onClose: () => void;
};

export function MockExamDatesDialog({ exam, onSaved, onClose }: MockExamDatesDialogProps) {
  const dates = useMockExamDates(exam);
  const [missing, setMissing] = useState(false);
  const [opensFixed] = useState(() => new Date(exam.opensAt ?? 0).getTime() <= Date.now());
  const action = usePortalAction();

  async function handleSubmit() {
    const read = dates.read();
    const closingMissing = Boolean(read && !read.closesAt && !exam.openEnded);
    setMissing(closingMissing);
    if (!read || closingMissing) return;
    const saved = await action.run(() =>
      updateMockExamDates(exam.id, {
        ...(dates.changed('opensAt') && { opensAt: read.opensAt }),
        ...(dates.changed('closesAt') && { closesAt: read.closesAt }),
        ...(dates.changed('resultsAt') && { resultsAt: read.resultsAt }),
      }),
    );
    if (saved) onSaved();
  }

  return (
    <FormDialog
      open
      title={MOCK_EXAM_DIALOG.datesHeading}
      submitLabel={MOCK_EXAM_DIALOG.save}
      busyLabel={MOCK_EXAM_DIALOG.saving}
      busy={action.busy}
      error={action.error || (missing ? MOCK_VALIDATION.closesInvalid : '')}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <DialogContentText>
        {exam.openEnded ? MOCK_EXAM_DIALOG.openEndedDatesText : MOCK_EXAM_DIALOG.releasedDatesText}
      </DialogContentText>
      <DateFields dates={dates} openEnded={exam.openEnded} opensFixed={opensFixed} />
    </FormDialog>
  );
}
