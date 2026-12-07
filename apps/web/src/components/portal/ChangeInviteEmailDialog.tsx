// "Wrong e-mail?" on a pending invite: the old invite is cancelled and a new one goes to the
// corrected address. The old link stops working, so whoever got it by mistake can't use it.

import TextField from '@mui/material/TextField';
import { useState } from 'react';

import { PARENT_INVITE_DIALOG, PORTAL_ERRORS } from '@/constants';
import type { ADMIN_STUDENT_PAGE } from '@/constants';
import { isValidEmail } from '@/lib/validation';

import { FormDialog } from './FormDialog';

type Words = typeof ADMIN_STUDENT_PAGE.account;

type ChangeInviteEmailDialogProps = {
  open: boolean;
  currentEmail: string;
  words: Pick<
    Words,
    | 'changeEmailTitle'
    | 'changeEmailText'
    | 'changeEmailSubmit'
    | 'changeEmailSending'
    | 'changeEmailSame'
    | 'emailLabel'
  >;
  busy: boolean;
  onSubmit: (email: string) => void;
  onClose: () => void;
};

export function ChangeInviteEmailDialog({
  open,
  currentEmail,
  words,
  busy,
  onSubmit,
  onClose,
}: ChangeInviteEmailDialogProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  function handleSubmit() {
    const address = email.trim();
    if (!address) return setError(PARENT_INVITE_DIALOG.emailRequired);
    if (!isValidEmail(address)) return setError(PORTAL_ERRORS.invalidEmail);
    if (address.toLowerCase() === currentEmail.toLowerCase())
      return setError(words.changeEmailSame);
    setError('');
    onSubmit(address);
  }

  function handleClose() {
    setEmail('');
    setError('');
    onClose();
  }

  return (
    <FormDialog
      open={open}
      title={words.changeEmailTitle}
      submitLabel={words.changeEmailSubmit}
      busyLabel={words.changeEmailSending}
      busy={busy}
      onSubmit={handleSubmit}
      onClose={handleClose}
    >
      <p>{words.changeEmailText(currentEmail)}</p>
      <TextField
        size="small"
        type="email"
        label={words.emailLabel}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={Boolean(error)}
        helperText={error}
        autoComplete="off"
      />
    </FormDialog>
  );
}
