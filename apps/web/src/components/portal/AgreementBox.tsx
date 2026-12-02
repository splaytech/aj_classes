// One required box beside the Terms: the care terms for parents, the code of conduct for students
// (December 2026). Used on the setup form and on "Before you continue", so the wording is identical.

import { JOIN_PAGE } from '@/constants';
import type { AgreementKind } from '@/constants';

import { errorIdFor } from './PortalField';
import formStyles from './PortalForm.module.css';

type AgreementBoxProps = {
  id: string;
  kind: AgreementKind;
  checked: boolean;
  onChange: (agreed: boolean) => void;
  error?: string;
  disabled?: boolean;
};

export function AgreementBox({ id, kind, checked, onChange, error, disabled }: AgreementBoxProps) {
  return (
    <div className={formStyles.field}>
      <label className={formStyles.consent} htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorIdFor(id) : undefined}
        />
        <span>{JOIN_PAGE.agreements[kind]}</span>
      </label>
      {error && (
        <p id={errorIdFor(id)} className={formStyles.fieldError}>
          {error}
        </p>
      )}
    </div>
  );
}
