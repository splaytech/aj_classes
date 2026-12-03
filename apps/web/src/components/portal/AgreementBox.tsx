// A student's required code of conduct box beside the Terms (December 2026).

import { JOIN_PAGE } from '@/constants';

import { errorIdFor } from './PortalField';
import formStyles from './PortalForm.module.css';

type AgreementBoxProps = {
  id: string;
  kind: keyof typeof JOIN_PAGE.agreements;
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
