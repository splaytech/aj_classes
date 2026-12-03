// "Before you continue": a signed-up user promoted to parent ticks the parent Terms box once, before
// any other portal page (Saurabh, 3 Dec 2026); it records the care terms (health and emergencies,
// drop-off and pick-up). Invited parents tick the same box on /portal/join. Only someone who owes
// it gets here (portal-access 'careTerms'); afterwards they carry on to the page they were going to.

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import { AuthCard, FormAlert, ParentTermsBox } from '@/components/portal';
import formStyles from '@/components/portal/PortalForm.module.css';
import { Button } from '@/components/ui';
import {
  CARE_TERMS_PAGE,
  PORTAL_ERRORS,
  PORTAL_QUERY,
  PORTAL_ROUTES,
  PORTAL_SEO,
  PORTAL_VALIDATION,
} from '@/constants';
import { safeNextPath } from '@/lib/portal-access';
import { guardPortalPage } from '@/lib/portal-guard';
import { buildPortalMeta } from '@/lib/seo';
import { acceptCareTerms, signOut } from '@/services';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.careTerms);
}

export async function clientLoader({ request }: ClientLoaderFunctionArgs) {
  await guardPortalPage(request, 'careTerms');
  return null;
}

export default function CareTermsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(agreed ? '' : PORTAL_VALIDATION.agreementRequired);
    if (!agreed) return;

    setFormError('');
    setSaving(true);
    const result = await acceptCareTerms({ health: true, pickup: true });
    if (result.ok) {
      const next = safeNextPath(searchParams.get(PORTAL_QUERY.next));
      navigate(next ?? PORTAL_ROUTES.root, { replace: true });
      return;
    }
    setSaving(false);
    setFormError(PORTAL_ERRORS[result.error]);
  }

  async function handleSignOut() {
    await signOut();
    navigate(PORTAL_ROUTES.login, { replace: true });
  }

  return (
    <AuthCard heading={CARE_TERMS_PAGE.heading} intro={CARE_TERMS_PAGE.intro}>
      <form className={formStyles.form} onSubmit={handleSubmit} noValidate>
        <ParentTermsBox
          id="care-terms"
          checked={agreed}
          onChange={setAgreed}
          error={error}
          disabled={saving}
        />
        <p className={formStyles.hint}>{CARE_TERMS_PAGE.choicesHint}</p>
        <FormAlert message={formError} />
        <Button type="submit" disabled={saving}>
          {saving ? CARE_TERMS_PAGE.submitting : CARE_TERMS_PAGE.submit}
        </Button>
        <button type="button" className={formStyles.textButton} onClick={handleSignOut}>
          {CARE_TERMS_PAGE.signOut}
        </button>
      </form>
    </AuthCard>
  );
}
