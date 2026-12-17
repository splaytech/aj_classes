// What a signed-up user or a parent is told about getting a code for a mock test. Students are not
// shown it: their code comes from AJ Classes.

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';

import { BUSINESS, MOCK_CODE_NOTE, ROUTES } from '@/constants';
import type { MockTakerArea } from '@/constants';

export function MockCodeNote({ area }: { area: MockTakerArea }) {
  if (area === 'student') return null;
  const texts = MOCK_CODE_NOTE[area];

  return (
    // A note, not an alert: nothing here needs to interrupt a screen reader.
    <Alert role="note" severity="info" sx={{ alignItems: 'center' }}>
      <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
        {texts.text}
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          {area === 'parent' && (
            <Button size="small" variant="outlined" href={`mailto:${BUSINESS.email}`}>
              {MOCK_CODE_NOTE.parent.contact}
            </Button>
          )}
          <Button size="small" variant="outlined" href={ROUTES.pay}>
            {texts.howToPay}
          </Button>
        </Stack>
      </Stack>
    </Alert>
  );
}
