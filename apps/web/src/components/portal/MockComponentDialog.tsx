// Add or change one component of a draft mock test (story A2). Its questions are added on the
// component's own page.

import TextField from '@mui/material/TextField';
import { useState } from 'react';

import {
  MOCK_COMPONENT_DIALOG,
  MOCK_EXAM_LIMITS,
  MOCK_SCORING,
  MOCK_TEST_DIALOG,
  MOCK_TEST_LIMITS,
} from '@/constants';
import { validateMockComponent } from '@/lib/mock-exams';
import type { MockComponentErrors } from '@/lib/mock-exams';
import { hasMockErrors, passMarkFromText } from '@/lib/mock-tests';
import { usePortalAction } from '@/lib/use-portal-action';
import { addMockComponent, updateMockComponent } from '@/services';
import type { MockExamComponent } from '@/services';

import { FormDialog } from './FormDialog';

type MockComponentDialogProps = {
  examId: string;
  /** The component being changed; null adds one. */
  existing: MockExamComponent | null;
  onSaved: () => void;
  onClose: () => void;
};

export function MockComponentDialog({
  examId,
  existing,
  onSaved,
  onClose,
}: MockComponentDialogProps) {
  const [name, setName] = useState(existing?.title ?? '');
  const [instructions, setInstructions] = useState(existing?.instructions ?? '');
  const [timeText, setTimeText] = useState(existing?.timeLimitMinutes?.toString() ?? '');
  const [weightText, setWeightText] = useState(String(existing?.weight ?? 0));
  const [passMarkText, setPassMarkText] = useState(existing?.passMark?.toString() ?? '');
  const [errors, setErrors] = useState<MockComponentErrors>({});
  const action = usePortalAction();

  async function handleSubmit() {
    const found = validateMockComponent({ name, timeText, weightText, passMarkText });
    setErrors(found);
    if (hasMockErrors(found)) return;
    const input = {
      title: name.trim(),
      instructions,
      timeLimitMinutes: Number(timeText),
      weight: Number(weightText),
      passMark: passMarkFromText(passMarkText),
    };
    const saved = await action.run(() =>
      existing ? updateMockComponent(existing.id, input) : addMockComponent(examId, input),
    );
    if (saved) onSaved();
  }

  return (
    <FormDialog
      open
      title={existing ? MOCK_COMPONENT_DIALOG.editHeading : MOCK_COMPONENT_DIALOG.newHeading}
      submitLabel={existing ? MOCK_COMPONENT_DIALOG.save : MOCK_COMPONENT_DIALOG.add}
      busyLabel={existing ? MOCK_COMPONENT_DIALOG.saving : MOCK_COMPONENT_DIALOG.adding}
      busy={action.busy}
      error={action.error}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <TextField
        label={MOCK_COMPONENT_DIALOG.nameLabel}
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={Boolean(errors.name)}
        helperText={errors.name}
        slotProps={{ htmlInput: { maxLength: MOCK_TEST_LIMITS.titleMax } }}
        required
      />
      <TextField
        label={MOCK_COMPONENT_DIALOG.instructionsLabel}
        value={instructions}
        onChange={(event) => setInstructions(event.target.value)}
        helperText={MOCK_TEST_DIALOG.instructionsHint}
        slotProps={{ htmlInput: { maxLength: MOCK_TEST_LIMITS.instructionsMax } }}
        multiline
        minRows={2}
      />
      <TextField
        label={MOCK_COMPONENT_DIALOG.timeLabel}
        type="number"
        value={timeText}
        onChange={(event) => setTimeText(event.target.value)}
        error={Boolean(errors.time)}
        helperText={errors.time}
        slotProps={{
          htmlInput: {
            min: MOCK_TEST_LIMITS.timeLimitMin,
            max: MOCK_TEST_LIMITS.timeLimitMax,
            step: 1,
          },
        }}
        required
      />
      <TextField
        label={MOCK_COMPONENT_DIALOG.weightLabel}
        type="number"
        value={weightText}
        onChange={(event) => setWeightText(event.target.value)}
        error={Boolean(errors.weight)}
        helperText={errors.weight ?? MOCK_COMPONENT_DIALOG.weightHint}
        slotProps={{
          htmlInput: {
            min: MOCK_EXAM_LIMITS.weightMin,
            max: MOCK_EXAM_LIMITS.weightMax,
            step: 1,
          },
        }}
      />
      <TextField
        label={MOCK_SCORING.passMarkLabel}
        type="number"
        value={passMarkText}
        onChange={(event) => setPassMarkText(event.target.value)}
        error={Boolean(errors.passMark)}
        helperText={errors.passMark}
        slotProps={{
          htmlInput: {
            min: MOCK_TEST_LIMITS.passMarkMin,
            max: MOCK_TEST_LIMITS.passMarkMax,
            step: 1,
          },
        }}
      />
    </FormDialog>
  );
}
