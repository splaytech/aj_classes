// "Sign in | Create account": two links that move between the two pages, shown as tabs.

import { Link } from 'react-router';

import { AUTH_TABS, PORTAL_ROUTES } from '@/constants';

import styles from './AuthCard.module.css';

type AuthTabsProps = { active: 'signIn' | 'signUp' };

function tabClass(isActive: boolean): string {
  return isActive ? `${styles.tab} ${styles.tabActive}` : `${styles.tab}`;
}

export function AuthTabs({ active }: AuthTabsProps) {
  return (
    <nav className={styles.tabs} aria-label={AUTH_TABS.label}>
      <Link
        to={PORTAL_ROUTES.login}
        className={tabClass(active === 'signIn')}
        aria-current={active === 'signIn' ? 'page' : undefined}
      >
        {AUTH_TABS.signIn}
      </Link>
      <Link
        to={PORTAL_ROUTES.signUp}
        className={tabClass(active === 'signUp')}
        aria-current={active === 'signUp' ? 'page' : undefined}
      >
        {AUTH_TABS.signUp}
      </Link>
    </nav>
  );
}

/** The "Or with email" line between the Google button and the form. */
export function AuthDivider({ label }: { label: string }) {
  return <p className={styles.divider}>{label}</p>;
}
