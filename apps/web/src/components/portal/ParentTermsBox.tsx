// A parent's one required box (Saurabh, 3 Dec 2026): the Terms, including fees and refunds, and the
// Privacy Policy, including emails and SMS. Used on the setup form and on "Before you continue", so
// the wording is identical.

import { JOIN_PAGE, LEGAL_LINKS } from '@/constants';

import { LegalLink } from './LegalLink';
import { errorIdFor } from './PortalField';
import formStyles from './PortalForm.module.css';

type ParentTermsBoxProps = {
  id: string;
  checked: boolean;
  onChange: (agreed: boolean) => void;
  error?: string;
  disabled?: boolean;
};

export function ParentTermsBox({ id, checked, onChange, error, disabled }: ParentTermsBoxProps) {
  const text = JOIN_PAGE.parentTerms;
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
        <span>
          {text.before}
          <LegalLink href={LEGAL_LINKS.terms}>{text.termsLink}</LegalLink>
          {text.between}
          <LegalLink href={LEGAL_LINKS.privacy}>{text.privacyLink}</LegalLink>
          {text.after}
        </span>
      </label>
      {error && (
        <p id={errorIdFor(id)} className={formStyles.fieldError}>
          {error}
        </p>
      )}
    </div>
  );
}
