// Every policy in one place (Saurabh, 7 Dec 2026). Public, but linked only from the consent boxes
// (setup form, sign-up finish step, "Our updated policies"), so it is not in the menu, the footer or
// the sitemap, and is kept out of search results. It is where the opt-out e-mail is explained.

import { SiteLayout } from '@/components/layout/SiteLayout';
import { Section } from '@/components/ui';
import { POLICIES_PAGE, ROUTES, SEO } from '@/constants';
import { buildPageMeta } from '@/lib/seo';

export function meta() {
  return buildPageMeta(SEO.policies, ROUTES.policies, { noIndex: true });
}

export default function PoliciesPage() {
  return (
    <SiteLayout>
      <Section>
        <h1>{POLICIES_PAGE.heading}</h1>
        <p>{POLICIES_PAGE.intro}</p>
        {POLICIES_PAGE.items.map((item) => (
          <div key={item.href}>
            <h2>
              <a href={item.href}>{item.label}</a>
            </h2>
            <p>{item.text}</p>
          </div>
        ))}
        <h2>{POLICIES_PAGE.coversHeading}</h2>
        <ul>
          {POLICIES_PAGE.covers.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <h2>{POLICIES_PAGE.choicesHeading}</h2>
        <p>{POLICIES_PAGE.choices}</p>
      </Section>
    </SiteLayout>
  );
}
