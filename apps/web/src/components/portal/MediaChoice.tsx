// A parent's one optional choice in Account → Your choices: sharing results and testimonial videos,
// the same box as on sign-up (Saurabh, 7 Dec 2026). Everything else a parent agreed to is part of
// the Terms. This is also where a parent withdraws it.

import { ACCOUNT_PAGE } from '@/constants';

import formStyles from './PortalForm.module.css';

type MediaChoiceProps = {
  id: string;
  checked: boolean;
  onChange: (agreed: boolean) => void;
  disabled?: boolean;
};

export function MediaChoice({ id, checked, onChange, disabled }: MediaChoiceProps) {
  return (
    <div className={formStyles.field}>
      <label className={formStyles.consent} htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span>{ACCOUNT_PAGE.choices.media}</span>
      </label>
    </div>
  );
}
