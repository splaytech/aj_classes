// A parent's one box: the Terms, including fees and refunds, and the Privacy Policy, including
// emails and SMS. On the setup form (`withConsents`) it also covers class recordings and sharing
// results and videos (Saurabh, 7 Dec 2026), with a line on how to opt out of each by e-mail. On
// "Before you continue" no consents are recorded, so it keeps the shorter wording.

import { CONSENT_OPT_OUT, JOIN_PAGE, LEGAL_LINKS } from '@/constants';

import { LegalLink } from './LegalLink';
import { errorIdFor } from './PortalField';
import formStyles from './PortalForm.module.css';

type ParentTermsBoxProps = {
  id: string;
  checked: boolean;
  onChange: (agreed: boolean) => void;
  error?: string;
  disabled?: boolean;
  withConsents?: boolean;
};

export function ParentTermsBox({
  id,
  checked,
  onChange,
  error,
  disabled,
  withConsents = false,
}: ParentTermsBoxProps) {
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
          {withConsents ? text.afterWithConsents : text.after}
        </span>
      </label>
      {withConsents && <p className={formStyles.hint}>{CONSENT_OPT_OUT}</p>}
      {error && (
        <p id={errorIdFor(id)} className={formStyles.fieldError}>
          {error}
        </p>
      )}
    </div>
  );
}
