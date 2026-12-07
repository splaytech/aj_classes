// The navy card beside the sign-in form. Decoration only, so screen readers skip it.

import { AUTH_BRAND } from '@/constants';

import styles from './AuthCard.module.css';

/** A four-pointed sparkle. */
function Sparkle({ className }: { className?: string }) {
  return (
    <svg className={`${styles.sparkle} ${className}`} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0c.8 6.6 5.4 11.2 12 12-6.6.8-11.2 5.4-12 12-.8-6.6-5.4-11.2-12-12C6.6 11.2 11.2 6.6 12 0Z" />
    </svg>
  );
}

/** A magic wand with a spark, on the yellow tile. */
function WandIcon() {
  return (
    <svg
      className={styles.brandIconSvg}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m3 21 11-11" />
      <path d="m14 10 2-2" />
      <path d="M17 3v3M15.5 4.5h3M20 9v2M19 10h2M10 3v2M9 4h2" />
    </svg>
  );
}

export function AuthBrandPanel() {
  return (
    <aside className={styles.stage} aria-hidden="true">
      <div className={styles.brandCard}>
        <Sparkle className={styles.sparkleLarge} />
        <Sparkle className={styles.sparkleSmall} />
        <div className={styles.brandTop}>
          <p className={styles.brandLabel}>{AUTH_BRAND.label}</p>
          <p className={styles.brandPill}>{AUTH_BRAND.pill}</p>
        </div>
        <div className={styles.brandMiddle}>
          <div className={styles.brandIcon}>
            <WandIcon />
          </div>
          <p className={styles.brandHeadline}>{AUTH_BRAND.headline}</p>
          <p className={styles.brandCopy}>{AUTH_BRAND.copy}</p>
        </div>
        <ol className={styles.steps}>
          {AUTH_BRAND.steps.map((step) => (
            <li key={step.number} className={styles.step}>
              <span className={styles.stepNumber}>{step.number}</span>
              <span className={styles.stepLabel}>{step.label}</span>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
