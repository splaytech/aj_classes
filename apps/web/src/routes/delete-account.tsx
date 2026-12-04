// How to ask for an account to be deleted (mobile app backend B3). Google Play needs a web page for
// it. Wording lives in content.constants.ts → ACCOUNT_DELETION, a draft for Saurabh's approval.

import { SiteLayout } from '@/components/layout/SiteLayout';
import { ButtonLink, Section } from '@/components/ui';
import { ACCOUNT_DELETION, BUSINESS, ROUTES, SEO } from '@/constants';
import { buildPageMeta } from '@/lib/seo';

export function meta() {
  return buildPageMeta(SEO.deleteAccount, ROUTES.deleteAccount);
}

const MAIL_LINK = `mailto:${BUSINESS.email}?subject=${encodeURIComponent(ACCOUNT_DELETION.emailSubject)}`;

export default function DeleteAccountPage() {
  return (
    <SiteLayout>
      <Section>
        <h1>{ACCOUNT_DELETION.heading}</h1>
        <p>{ACCOUNT_DELETION.intro}</p>

        {ACCOUNT_DELETION.sections.map((section) => (
          <div key={section.heading}>
            <h2>{section.heading}</h2>
            <p>{section.text}</p>
          </div>
        ))}

        <p>
          <a href={MAIL_LINK}>{BUSINESS.email}</a>
        </p>
        <p>
          <a href={ROUTES.privacy}>{ACCOUNT_DELETION.privacyLink}</a>
        </p>
        <p>
          <a href={ROUTES.home}>{ACCOUNT_DELETION.backHome}</a>
        </p>
      </Section>
    </SiteLayout>
  );
}

export function ErrorBoundary() {
  return (
    <SiteLayout>
      <Section>
        <h1>{ACCOUNT_DELETION.errorBoundary.heading}</h1>
        <p>{ACCOUNT_DELETION.errorBoundary.text}</p>
        <ButtonLink href={ROUTES.home}>{ACCOUNT_DELETION.errorBoundary.backHome}</ButtonLink>
      </Section>
    </SiteLayout>
  );
}
