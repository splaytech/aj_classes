// Fees and Mock tests: what most visitors come for, always in view in the sticky header. "Mock
// tests" gets a Live tag while one is open, so people still see it after the big bar above the
// header (MockNoticeBar) has scrolled away.

import { ClipboardList, Tag } from 'lucide-react';
import { useLocation } from 'react-router';

import { A11Y, APP_CONFIG, NAV, PORTAL_ROUTES } from '@/constants';
import { isMockTestLive } from '@/lib/mock-notice';
import { useMockNotices } from '@/lib/use-mock-notice';

import styles from './QuickLinks.module.css';

export function QuickLinks({ onFollow }: { onFollow: () => void }) {
  const { pathname } = useLocation();
  const isLive = isMockTestLive(useMockNotices(), new Date());
  const isFeesPage = pathname.replace(/\/$/, '') === NAV.feesLink.href;

  return (
    <nav className={styles.quickLinks} aria-label={A11Y.quickLinks}>
      <a
        className={styles.link}
        href={NAV.feesLink.href}
        onClick={onFollow}
        aria-current={isFeesPage ? 'page' : undefined}
      >
        <Tag aria-hidden="true" />
        {NAV.feesLink.label}
      </a>
      {APP_CONFIG.features.portal && (
        <a className={styles.link} href={PORTAL_ROUTES.login} onClick={onFollow}>
          <ClipboardList aria-hidden="true" />
          {NAV.mockTestsLink.label}
          {isLive && (
            <>
              {' '}
              <span className={styles.liveTag}>{NAV.mockTestsLink.liveTag}</span>
            </>
          )}
        </a>
      )}
    </nav>
  );
}
