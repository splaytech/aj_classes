// A big bar above the header while a mock test is open or about to open, with Sign in and
// Register. It renders nothing until the live check finds a test, so the pre-rendered pages
// are unchanged when none is live. It grows in rather than jumping (MockNoticeBar.module.css).

import { APP_CONFIG, MOCK_NOTICE, PORTAL_ROUTES, ROUTES } from '@/constants';
import { describeMockNotice } from '@/lib/mock-notice';
import { useMockNotice } from '@/lib/use-mock-notice';

import styles from './MockNoticeBar.module.css';

export function MockNoticeBar() {
  const notice = useMockNotice();
  if (!notice) return null;

  const { heading, detail } = describeMockNotice(notice, new Date());

  return (
    <div className={styles.grow}>
      <section className={styles.bar} aria-label={MOCK_NOTICE.regionLabel}>
        <div className={styles.inner}>
          <p className={styles.text}>
            <strong className={styles.heading}>{heading}</strong>
            <span className={styles.detail}>{detail}</span>
          </p>
          {APP_CONFIG.features.portal && (
            <div className={styles.actions}>
              <a className={styles.primary} href={PORTAL_ROUTES.login}>
                {MOCK_NOTICE.signIn}
              </a>
              <a className={styles.secondary} href={PORTAL_ROUTES.signUp}>
                {MOCK_NOTICE.register}
              </a>
            </div>
          )}
          <p className={styles.fee}>
            {MOCK_NOTICE.fee.price} <a href={ROUTES.terms}>{MOCK_NOTICE.fee.terms}</a>{' '}
            {MOCK_NOTICE.fee.payIntro}{' '}
            <a href={MOCK_NOTICE.howToPayPath}>{MOCK_NOTICE.fee.howToPay}</a>
          </p>
        </div>
      </section>
    </div>
  );
}
