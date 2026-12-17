// A big bar above the header while a mock test is open or about to open, with Sign in and
// Register; before the first test is released, the "go live on Friday" announcement instead. It
// renders nothing until the browser decides, so the pre-rendered pages are unchanged. It grows in rather than jumping (MockNoticeBar.module.css).

import {
  APP_CONFIG,
  MOCK_CLOCK,
  MOCK_LAUNCH,
  MOCK_NOTICE,
  PORTAL_ROUTES,
  ROUTES,
  SECTION_IDS,
  sectionLink,
} from '@/constants';
import { describeMockNotice, isOpenNow } from '@/lib/mock-notice';
import { useLaunchBar } from '@/lib/use-launch-bar';
import { useMockNotice } from '@/lib/use-mock-notice';
import { MockCountdown } from './MockCountdown';

import styles from './MockNoticeBar.module.css';

export function MockNoticeBar() {
  const notice = useMockNotice();
  const launching = useLaunchBar();
  // A released test is the real thing, so it wins over the "going live" announcement.
  if (notice) return <LiveBar notice={notice} />;
  return launching ? <LaunchBar /> : null;
}

/** "Mock tests go live on Friday from 3 pm", before the first one is released. */
function LaunchBar() {
  return (
    <div className={styles.grow}>
      <section className={styles.bar} aria-label={MOCK_LAUNCH.regionLabel}>
        <div className={styles.inner}>
          <p className={styles.text}>
            <strong className={styles.heading}>{MOCK_LAUNCH.heading}</strong>
            <span className={styles.detail}>{MOCK_LAUNCH.detail}</span>
          </p>
          <MockCountdown until={MOCK_LAUNCH.opensAt} label={MOCK_CLOCK.opensIn} />
          <div className={styles.actions}>
            <a className={styles.primary} href={sectionLink(SECTION_IDS.contact)}>
              {MOCK_LAUNCH.registerInterest}
            </a>
            {APP_CONFIG.features.portal && (
              <a className={styles.secondary} href={PORTAL_ROUTES.signUp}>
                {MOCK_LAUNCH.createAccount}
              </a>
            )}
          </div>
          <p className={styles.fee}>
            {MOCK_LAUNCH.scope.text} <a href={ROUTES.terms}>{MOCK_LAUNCH.scope.terms}</a>
          </p>
        </div>
      </section>
    </div>
  );
}

function LiveBar({ notice }: { notice: NonNullable<ReturnType<typeof useMockNotice>> }) {
  const { heading, detail } = describeMockNotice(notice, new Date());

  return (
    <div className={styles.grow}>
      <section className={styles.bar} aria-label={MOCK_NOTICE.regionLabel}>
        <div className={styles.inner}>
          <p className={styles.text}>
            <strong className={styles.heading}>{heading}</strong>
            <span className={styles.detail}>{detail}</span>
          </p>
          {isOpenNow(notice, new Date()) ? (
            <MockCountdown until={notice.closesAt} label={MOCK_CLOCK.closesIn} />
          ) : (
            <MockCountdown until={notice.opensAt} label={MOCK_CLOCK.opensIn} />
          )}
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
            {MOCK_NOTICE.fee.payIntro} <a href={ROUTES.pay}>{MOCK_NOTICE.fee.howToPay}</a>
          </p>
        </div>
      </section>
    </div>
  );
}
