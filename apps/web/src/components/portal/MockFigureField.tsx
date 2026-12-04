// The optional figure in the question dialog: add, preview, change or remove. Nothing is uploaded
// until the question is saved.

import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import Stack from '@mui/material/Stack';
import { useEffect, useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';

import { MOCK_FIGURE, MOCK_FIGURE_LIMITS } from '@/constants';
import { checkFigureFile, prepareFigure } from '@/lib/figure';
import type { MockFigureRef } from '@/services';

import { MockFigure } from './MockFigure';

type MockFigureFieldProps = {
  saved: MockFigureRef | undefined;
  /** Left out keeps the saved figure, null removes it, a Blob replaces it. */
  change: Blob | null | undefined;
  onChange: (change: Blob | null | undefined) => void;
};

export function MockFigureField({ saved, change, onChange }: MockFigureFieldProps) {
  const [error, setError] = useState('');
  const previewUrl = usePreviewUrl(change);
  const hasFigure = change ? true : change === undefined && Boolean(saved);

  async function handleFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // choosing the same file again should still trigger a change
    if (!file) return;

    const problem = checkFigureFile(file);
    const prepared = problem ? null : await prepareFigure(file);
    setError(problem || (prepared ? '' : MOCK_FIGURE.unreadable));
    if (prepared) onChange(prepared);
  }

  // With nothing saved, removing a chosen file is the same as never choosing one.
  function remove() {
    setError('');
    onChange(saved ? null : undefined);
  }

  return (
    <FormControl component="fieldset" error={Boolean(error)}>
      <FormLabel component="legend">{MOCK_FIGURE.label}</FormLabel>
      <FormHelperText error={false}>{MOCK_FIGURE.hint}</FormHelperText>
      <Stack spacing={2} sx={{ mt: 2, alignItems: 'flex-start' }}>
        {hasFigure && (
          <MockFigure url={previewUrl ?? saved?.url ?? null} alt={MOCK_FIGURE.previewAlt} />
        )}
        <Stack direction="row" spacing={2}>
          <Button variant="outlined" component="label">
            {hasFigure ? MOCK_FIGURE.change : MOCK_FIGURE.add}
            <input
              hidden
              type="file"
              accept={MOCK_FIGURE_LIMITS.acceptedTypes.join(',')}
              onChange={handleFileChosen}
            />
          </Button>
          {hasFigure && (
            <Button color="error" onClick={remove}>
              {MOCK_FIGURE.remove}
            </Button>
          )}
        </Stack>
      </Stack>
      {error && <FormHelperText role="alert">{error}</FormHelperText>}
    </FormControl>
  );
}

/** A temporary link to a chosen file, released when it changes or the dialog closes. */
function usePreviewUrl(change: Blob | null | undefined): string | null {
  const url = useMemo(() => (change ? URL.createObjectURL(change) : null), [change]);
  useEffect(() => {
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);
  return url;
}
