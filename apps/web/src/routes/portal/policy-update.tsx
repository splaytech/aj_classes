// "Our updated policies": every account accepts the new Terms and Privacy Policy once, on its next
// sign-in, before it sees any other portal page (Saurabh, 7 Dec 2026). Accepting turns on the
// consents a parent or signed-up user can have (the database does it). Only an account that owes
// it gets here (portal-access 'policyUpdate'); afterwards it carries on to the page it was heading to.

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useLoaderData, useNavigate, useSearchParams } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';

import { AuthCard, FormAlert, LegalLink, ParentTermsBox } from '@/components/portal';
import { errorIdFor } from '@/components/portal/PortalField';
import formStyles from '@/components/portal/PortalForm.module.css';
import { Button } from '@/components/ui';
import {
  LEGAL_LINKS,
  POLICY_UPDATE_PAGE,
  PORTAL_ERRORS,
  PORTAL_QUERY,
  PORTAL_ROUTES,
  PORTAL_SEO,
  PORTAL_VALIDATION,
  ROUTES,
} from '@/constants';
import type { AppRole } from '@/constants';
import { safeNextPath } from '@/lib/portal-access';
import { guardPortalPage } from '@/lib/portal-guard';
import { buildPortalMeta } from '@/lib/seo';
import { acceptPolicyUpdate, signOut } from '@/services';

const BOX_ID = 'policy-update';

export function meta() {
  return buildPortalMeta(PORTAL_SEO.policyUpdate);
}

export async function clientLoader({ request }: ClientLoaderFunctionArgs) {
  const guarded = await guardPortalPage(request, 'policyUpdate');
  return { role: guarded?.access.profile?.role ?? null };
}

/** Parents and signed-up users have consents; everyone else agrees to the two policies only. */
function hasConsents(role: AppRole | null): boolean {
  return role === 'parent' || role === 'user';
}

export default function PolicyUpdatePage() {
  const { role } = useLoaderData<typeof clientLoader>();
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
    const result = await acceptPolicyUpdate();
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

  const words = POLICY_UPDATE_PAGE.terms;
  return (
    <AuthCard heading={POLICY_UPDATE_PAGE.heading} intro={POLICY_UPDATE_PAGE.intro}>
      <form className={formStyles.form} onSubmit={handleSubmit} noValidate>
        {hasConsents(role) ? (
          <ParentTermsBox
            id={BOX_ID}
            withConsents
            checked={agreed}
            onChange={setAgreed}
            error={error}
            disabled={saving}
          />
        ) : (
          <div className={formStyles.field}>
            <label className={formStyles.consent} htmlFor={BOX_ID}>
              <input
                id={BOX_ID}
                type="checkbox"
                checked={agreed}
                disabled={saving}
                onChange={(event) => setAgreed(event.target.checked)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorIdFor(BOX_ID) : undefined}
              />
              <span>
                {words.before}
                <LegalLink href={LEGAL_LINKS.terms}>{words.termsLink}</LegalLink>
                {words.between}
                <LegalLink href={LEGAL_LINKS.privacy}>{words.privacyLink}</LegalLink>
                {words.after} <LegalLink href={ROUTES.policies}>{words.policiesLink}</LegalLink>
              </span>
            </label>
            {error && (
              <p id={errorIdFor(BOX_ID)} className={formStyles.fieldError}>
                {error}
              </p>
            )}
          </div>
        )}
        <FormAlert message={formError} />
        <Button type="submit" disabled={saving}>
          {saving ? POLICY_UPDATE_PAGE.submitting : POLICY_UPDATE_PAGE.submit}
        </Button>
        <button type="button" className={formStyles.textButton} onClick={handleSignOut}>
          {POLICY_UPDATE_PAGE.signOut}
        </button>
      </form>
    </AuthCard>
  );
}
