// The "Or with email" line between the Google button and the form.

import styles from './AuthDivider.module.css';

export function AuthDivider({ label }: { label: string }) {
  return <p className={styles.divider}>{label}</p>;
}
