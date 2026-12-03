// "Before you continue": a signed-up user promoted to parent agrees to the two care terms (health
// and emergencies, drop-off and pick-up) once, before any other portal page (Saurabh, 3 Dec 2026).
// Invited parents tick the same boxes on /portal/join. Only someone who owes them gets here
// (portal-access 'careTerms'); afterwards they carry on to the page they were going to.

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import { AgreementBox, AuthCard, FormAlert, LegalLink } from '@/components/portal';
import formStyles from '@/components/portal/PortalForm.module.css';
import { Button } from '@/components/ui';
import {
  CARE_TERMS_PAGE,
  LEGAL_LINKS,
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

const CARE_KINDS = ['health', 'pickup'] as const;
type CareKind = (typeof CARE_KINDS)[number];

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
  const [agreed, setAgreed] = useState<Record<CareKind, boolean>>({ health: false, pickup: false });
  const [errors, setErrors] = useState<Partial<Record<CareKind, string>>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = Object.fromEntries(
      CARE_KINDS.filter((kind) => !agreed[kind]).map((kind) => [
        kind,
        PORTAL_VALIDATION.agreementRequired,
      ]),
    );
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setFormError('');
    setSaving(true);
    const result = await acceptCareTerms(agreed);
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
        {CARE_KINDS.map((kind) => (
          <AgreementBox
            key={kind}
            id={`care-terms-${kind}`}
            kind={kind}
            checked={agreed[kind]}
            onChange={(value) => setAgreed((current) => ({ ...current, [kind]: value }))}
            error={errors[kind]}
            disabled={saving}
          />
        ))}
        <p className={formStyles.hint}>
          {CARE_TERMS_PAGE.legal.before}
          <LegalLink href={LEGAL_LINKS.terms}>{CARE_TERMS_PAGE.legal.termsLink}</LegalLink>
          {CARE_TERMS_PAGE.legal.between}
          <LegalLink href={LEGAL_LINKS.privacy}>{CARE_TERMS_PAGE.legal.privacyLink}</LegalLink>
          {CARE_TERMS_PAGE.legal.after}
        </p>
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
