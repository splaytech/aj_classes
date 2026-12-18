// The make-up class policy (/make-up-classes). Wording lives in policy.constants.ts →
// MAKE_UP_POLICY, in the business's own words.

import { SiteLayout } from '@/components/layout/SiteLayout';
import { Section } from '@/components/ui';
import { MAKE_UP_POLICY, ROUTES, SEO } from '@/constants';
import { buildPageMeta } from '@/lib/seo';

export function meta() {
  return buildPageMeta(SEO.makeUpClasses, ROUTES.makeUpClasses);
}

export default function MakeUpClassesPage() {
  return (
    <SiteLayout>
      <Section>
        <article>
          <h1>{MAKE_UP_POLICY.heading}</h1>
          <p>{MAKE_UP_POLICY.greeting}</p>
          {MAKE_UP_POLICY.intro.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {MAKE_UP_POLICY.sections.map((section) => (
            <div key={section.heading}>
              <h2>{section.heading}</h2>
              <ul>
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          ))}
          <p>{MAKE_UP_POLICY.closing}</p>
        </article>
      </Section>
    </SiteLayout>
  );
}
