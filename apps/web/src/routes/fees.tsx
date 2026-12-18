// Public fees page (/fees). Pre-rendered with every year's fees in the HTML; the year picker only
// chooses which one is on screen. Wording and figures live in fees.constants.ts → FEES.

import { useState } from 'react';

import { FeeYearPanel } from '@/components/fees/FeeYearPanel';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { ButtonLink, Container, Section } from '@/components/ui';
import { FEES, ROUTES, SECTION_IDS, sectionLink } from '@/constants';
import { buildPageMeta } from '@/lib/seo';

import styles from './fees.module.css';

export function meta() {
  return buildPageMeta(FEES.seo, ROUTES.fees);
}

export default function FeesPage() {
  const [selected, setSelected] = useState<number>(FEES.defaultYear);
  const enquire = sectionLink(SECTION_IDS.contact);

  return (
    <SiteLayout>
      <header className={styles.hero}>
        <Container>
          <p className={styles.eyebrow}>{FEES.eyebrow}</p>
          <h1 className={styles.title}>{FEES.heading}</h1>
          <p className={styles.intro}>{FEES.intro}</p>
          <ul className={styles.proof}>
            {FEES.proof.map((item) => (
              <li key={item.label}>
                <strong>{item.value}</strong>
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </Container>
      </header>

      <Section tone="subtle">
        <h2 className={styles.centred}>{FEES.pickerHeading}</h2>
        <div className={styles.picker} role="group" aria-label={FEES.pickerHeading}>
          {FEES.years.map(({ year }) => (
            <button
              key={year}
              type="button"
              className={styles.year}
              aria-pressed={year === selected}
              onClick={() => setSelected(year)}
            >
              {FEES.yearLabel(year)}
            </button>
          ))}
        </div>
        {FEES.years.map((year) => (
          <FeeYearPanel key={year.year} data={year} hidden={year.year !== selected} />
        ))}
        <p className={styles.smallPrint}>
          {FEES.smallPrint} <a href={ROUTES.terms}>{FEES.termsLink}</a>
          {FEES.linkSeparator}
          <a href={ROUTES.pay}>{FEES.payLink}</a>
          {FEES.linkSeparator}
          <a href={ROUTES.makeUpClasses}>{FEES.makeUpLink}</a>
        </p>
      </Section>

      <Section heading={FEES.included.heading}>
        <ul className={styles.included}>
          {FEES.included.items.map((item) => (
            <li key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
        <div className={styles.support}>
          <div>
            <h2>{FEES.support.heading}</h2>
            <p>{FEES.support.text}</p>
          </div>
          <a href={enquire}>{FEES.support.link}</a>
        </div>
      </Section>

      <Section tone="inverse">
        <div className={styles.closing}>
          <h2>{FEES.closing.heading}</h2>
          <p>{FEES.closing.text}</p>
          <ButtonLink href={enquire}>{FEES.cta}</ButtonLink>
        </div>
      </Section>
    </SiteLayout>
  );
}

// Anything unexpected while showing the page: keep the site's header and footer, never a blank page.
export function ErrorBoundary() {
  return (
    <SiteLayout>
      <Section>
        <h1>{FEES.errorBoundary.heading}</h1>
        <p>{FEES.errorBoundary.text}</p>
        <ButtonLink href={ROUTES.home}>{FEES.errorBoundary.backHome}</ButtonLink>
      </Section>
    </SiteLayout>
  );
}
