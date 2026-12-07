// The page used by sign-in, sign-up, password and two-step pages: the form on a white side, and
// (from tablet up) the navy brand card beside it.

import type { ReactNode } from 'react';

import { Logo } from '@/components/ui';
import { A11Y, PORTAL_COMMON, ROUTES, SECTION_IDS } from '@/constants';

import { AuthBrandPanel } from './AuthBrandPanel';
import styles from './AuthCard.module.css';

type AuthCardProps = {
  heading: string;
  intro?: string;
  /** The small yellow line above the heading, e.g. "Welcome back". */
  eyebrow?: string;
  children?: ReactNode;
};

export function AuthCard({ heading, intro, eyebrow, children }: AuthCardProps) {
  return (
    <div className={styles.page}>
      <div className={styles.formSide}>
        <a href={ROUTES.home} className={styles.logoLink} aria-label={A11Y.homeLink}>
          <Logo />
        </a>
        <main id={SECTION_IDS.main} className={styles.main}>
          {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
          <h1 className={styles.heading}>{heading}</h1>
          {intro && <p className={styles.intro}>{intro}</p>}
          {children}
        </main>
        <a href={ROUTES.home} className={styles.backLink}>
          {PORTAL_COMMON.backToSite}
        </a>
      </div>
      <AuthBrandPanel />
    </div>
  );
}
