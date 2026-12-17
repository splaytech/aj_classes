// A taker enters a code to unlock a mock test that needs one (docs/delivery/2026-12-03-mock-test-
// codes). The database checks the code and says why it refused one; this form only shows it.

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import type { FormEvent } from 'react';

import { MOCK_CODE_ENTRY } from '@/constants';
import { usePortalAction } from '@/lib/use-portal-action';
import { redeemMockCode } from '@/services';
import type { Result } from '@/services';

import { SectionCard } from './Panels';

type MockCodeFormProps = {
  testId: string;
  /** Called once the test is unlocked, so the page can reload and show Start. */
  onUnlocked: () => void;
  /** A mock test with components redeems through its own function. */
  redeem?: (testId: string, code: string) => Promise<Result>;
};

export function MockCodeForm({ testId, onUnlocked, redeem = redeemMockCode }: MockCodeFormProps) {
  const [code, setCode] = useState('');
  const [emptyError, setEmptyError] = useState(false);
  const action = usePortalAction();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const empty = code.trim() === '';
    setEmptyError(empty);
    if (empty) return;
    if (await action.run(() => redeem(testId, code), MOCK_CODE_ENTRY.unlocked)) onUnlocked();
  }

  return (
    <SectionCard title={MOCK_CODE_ENTRY.heading}>
      <Stack component="form" spacing={2} noValidate onSubmit={handleSubmit}>
        <Typography>{MOCK_CODE_ENTRY.text}</Typography>
        {action.error && <Alert severity="error">{action.error}</Alert>}
        <TextField
          id="mock-code"
          label={MOCK_CODE_ENTRY.label}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          error={emptyError}
          helperText={emptyError ? MOCK_CODE_ENTRY.empty : MOCK_CODE_ENTRY.hint}
          autoComplete="off"
          slotProps={{
            htmlInput: { maxLength: 40, autoCapitalize: 'characters', spellCheck: false },
          }}
          sx={{ maxWidth: 320 }}
        />
        <Stack direction="row">
          <Button type="submit" variant="contained" disabled={action.busy}>
            {action.busy ? MOCK_CODE_ENTRY.unlocking : MOCK_CODE_ENTRY.unlock}
          </Button>
        </Stack>
      </Stack>
    </SectionCard>
  );
}
