// Form building blocks for the staff portal: a labelled field, password and code inputs,
// and the error / success messages. Inputs are wired to their errors for screen readers.

import { useState } from 'react';
import type { ChangeEvent, ReactNode, Ref } from 'react';

import { AUTH_LIMITS, PORTAL_COMMON } from '@/constants';

import styles from './PortalForm.module.css';

export function errorIdFor(fieldId: string): string {
  return `${fieldId}-error`;
}

function hintIdFor(fieldId: string): string {
  return `${fieldId}-hint`;
}

/** Props that link an input to its hint and error message. */
function describedBy(id: string, error?: string, hint?: string) {
  const ids = [hint ? hintIdFor(id) : '', error ? errorIdFor(id) : ''].filter(Boolean);
  return {
    'aria-invalid': Boolean(error),
    'aria-describedby': ids.length > 0 ? ids.join(' ') : undefined,
  };
}

type PortalFieldProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  /** A link on the label's row, at the right, e.g. "Forgot password?". */
  labelAction?: ReactNode;
  children: ReactNode;
};

export function PortalField({ id, label, error, hint, labelAction, children }: PortalFieldProps) {
  const labelElement = (
    <label className={styles.label} htmlFor={id}>
      {label}
    </label>
  );

  return (
    <div className={styles.field}>
      {labelAction ? (
        <div className={styles.labelRow}>
          {labelElement}
          {labelAction}
        </div>
      ) : (
        labelElement
      )}
      {hint && (
        <p id={hintIdFor(id)} className={styles.hint}>
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={errorIdFor(id)} className={styles.fieldError}>
          {error}
        </p>
      )}
    </div>
  );
}

type TextInputProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'email' | 'tel' | 'date';
  /** Which on-screen keyboard phones show, e.g. the phone keypad. */
  inputMode?: 'tel' | 'decimal';
  autoComplete?: string;
  placeholder?: string;
  error?: string;
  hint?: string;
  maxLength?: number;
  /** For forms that move focus to this field when it has an error. */
  ref?: Ref<HTMLInputElement>;
};

export function TextInput({
  id,
  label,
  value,
  onChange,
  type = 'text',
  inputMode,
  autoComplete,
  placeholder,
  error,
  hint,
  maxLength,
  ref,
}: TextInputProps) {
  return (
    <PortalField id={id} label={label} error={error} hint={hint}>
      <input
        ref={ref}
        id={id}
        type={type}
        inputMode={inputMode}
        className={styles.input}
        autoComplete={autoComplete}
        placeholder={placeholder}
        maxLength={maxLength}
        value={value}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        {...describedBy(id, error, hint)}
      />
    </PortalField>
  );
}

type TextAreaInputProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  rows?: number;
  error?: string;
  hint?: string;
  /** Shown under the box, e.g. "120 / 1000 characters". */
  counter?: string;
  /** For forms that move focus to this field when it has an error. */
  ref?: Ref<HTMLTextAreaElement>;
};

export function TextAreaInput({
  id,
  label,
  value,
  onChange,
  maxLength,
  rows = 6,
  error,
  hint,
  counter,
  ref,
}: TextAreaInputProps) {
  return (
    <PortalField id={id} label={label} error={error} hint={hint}>
      <textarea
        ref={ref}
        id={id}
        className={styles.input}
        rows={rows}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...describedBy(id, error, hint)}
      />
      {counter && (
        <p className={styles.hint} aria-live="polite">
          {counter}
        </p>
      )}
    </PortalField>
  );
}

/** An eye; crossed out while the password is showing, so the button hides it. */
function EyeIcon({ crossedOut }: { crossedOut: boolean }) {
  return (
    <svg
      className={styles.eyeIcon}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {crossedOut && <path d="m3 3 18 18" />}
    </svg>
  );
}

type PasswordInputProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** "current-password" on sign-in, "new-password" when choosing one. */
  autoComplete: 'current-password' | 'new-password';
  placeholder?: string;
  error?: string;
  hint?: string;
  labelAction?: ReactNode;
};

export function PasswordInput({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  error,
  hint,
  labelAction,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <PortalField id={id} label={label} error={error} hint={hint} labelAction={labelAction}>
      <div className={styles.inputRow}>
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className={styles.input}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          {...describedBy(id, error, hint)}
        />
        <button
          type="button"
          className={styles.eyeButton}
          aria-controls={id}
          aria-label={visible ? PORTAL_COMMON.hidePasswordLabel : PORTAL_COMMON.showPasswordLabel}
          onClick={() => setVisible(!visible)}
        >
          <EyeIcon crossedOut={visible} />
        </button>
      </div>
    </PortalField>
  );
}

type CodeInputProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** How many digits; the authenticator code length unless given. */
  length?: number;
};

/**
 * A code from an authenticator app (6 digits) or an email (`length` = AUTH_LIMITS.emailCodeLength).
 * Phones offer the number keypad.
 */
export function CodeInput({
  id,
  label,
  value,
  onChange,
  error,
  length = AUTH_LIMITS.codeLength,
}: CodeInputProps) {
  return (
    <PortalField id={id} label={label} error={error}>
      <input
        id={id}
        className={`${styles.input} ${styles.code}`}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={length}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
        {...describedBy(id, error)}
      />
    </PortalField>
  );
}

/** A problem with the whole form, e.g. "Email or password is incorrect." */
export function FormAlert({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p className={styles.alert} role="alert">
      {message}
    </p>
  );
}

/** Good news, e.g. "Password changed." */
export function FormStatus({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p className={styles.status} role="status">
      {message}
    </p>
  );
}
