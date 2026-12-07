// "Sign in | Create account": two links that move between the two pages, shown as tabs.

import { Link } from 'react-router';

import { AUTH_TABS, PORTAL_ROUTES } from '@/constants';

import styles from './AuthTabs.module.css';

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
