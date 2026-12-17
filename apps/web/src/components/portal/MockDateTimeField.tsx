// A date and time picker for a mock test with components. The value is the Melbourne wall-clock
// time; lib/melbourne-time turns it into the instant that is stored.

import { useTheme } from '@mui/material/styles';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import type { Dayjs } from 'dayjs';
import type { RefObject } from 'react';

import { closesPickerDesktopQuery } from './MockClosingDialogs';

type MockDateTimeFieldProps = {
  label: string;
  value: Dayjs | null;
  onChange: (value: Dayjs | null) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  error?: string;
  hint?: string;
  disabled?: boolean;
};

export function MockDateTimeField({
  label,
  value,
  onChange,
  inputRef,
  error,
  hint,
  disabled,
}: MockDateTimeFieldProps) {
  const theme = useTheme();
  return (
    <DateTimePicker
      desktopModeMediaQuery={closesPickerDesktopQuery(theme)}
      label={label}
      value={value}
      onChange={onChange}
      disabled={disabled}
      slotProps={{
        field: { clearable: true },
        textField: { inputRef, fullWidth: true, error: Boolean(error), helperText: error ?? hint },
      }}
    />
  );
}
