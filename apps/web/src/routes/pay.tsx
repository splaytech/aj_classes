// Public "How to pay" page (/pay): our PayID (the ABN) and the family code that tells us who
// paid. Wording lives in payments.constants.ts → PAY_PAGE.

import { SiteLayout } from '@/components/layout/SiteLayout';
import { ButtonLink, Container, Section } from '@/components/ui';
import { BUSINESS, PAY_PAGE, PAYID_NAME, ROUTES } from '@/constants';
import { buildPageMeta } from '@/lib/seo';

import styles from './pay.module.css';

export function meta() {
  return buildPageMeta(PAY_PAGE.seo, ROUTES.pay);
}

export default function PayPage() {
  const { details } = PAY_PAGE;

  return (
    <SiteLayout>
      <header className={styles.hero}>
        <Container>
          <p className={styles.eyebrow}>{PAY_PAGE.eyebrow}</p>
          <h1 className={styles.title}>{PAY_PAGE.heading}</h1>
          <p className={styles.intro}>{PAY_PAGE.intro}</p>
        </Container>
      </header>

      <Section>
        <div className={styles.details}>
          <h2>{details.heading}</h2>
          <dl className={styles.facts}>
            <dt>{details.typeLabel}</dt>
            <dd>{details.type}</dd>
            <dt>{details.numberLabel}</dt>
            <dd className={styles.number}>{BUSINESS.abn}</dd>
            <dt>{details.nameLabel}</dt>
            <dd>{PAYID_NAME}</dd>
          </dl>
          <p className={styles.note}>{details.nameNote}</p>
        </div>

        <h2 className={styles.centred}>{PAY_PAGE.stepsHeading}</h2>
        <ol className={styles.steps}>
          {PAY_PAGE.steps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>

        <div className={styles.after}>
          <h2>{PAY_PAGE.after.heading}</h2>
          <p>{PAY_PAGE.after.text}</p>
          <p>
            {PAY_PAGE.help.text} <a href={`mailto:${BUSINESS.email}`}>{PAY_PAGE.help.link}</a>
          </p>
          <ButtonLink href={ROUTES.fees}>{PAY_PAGE.feesLink}</ButtonLink>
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
        <h1>{PAY_PAGE.errorBoundary.heading}</h1>
        <p>{PAY_PAGE.errorBoundary.text}</p>
        <ButtonLink href={ROUTES.home}>{PAY_PAGE.errorBoundary.backHome}</ButtonLink>
      </Section>
    </SiteLayout>
  );
}
