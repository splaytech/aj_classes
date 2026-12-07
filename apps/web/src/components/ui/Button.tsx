// Buttons and button-styled links. Looks: "primary" (filled), "secondary" (outlined), "neutral"
// (outlined in grey, e.g. Continue with Google) and "auth" (navy, with an arrow: the sign-in pages'
// main button). `fullWidth` stretches a button across its column.

import type { ReactNode } from 'react';

import styles from './Button.module.css';

type Variant = 'primary' | 'secondary' | 'neutral' | 'auth';

function classNameFor(variant: Variant, fullWidth = false): string {
  const base = `${styles.button} ${styles[variant]}`;
  return fullWidth ? `${base} ${styles.fullWidth}` : base;
}

type ButtonProps = {
  children: ReactNode;
  variant?: Variant;
  fullWidth?: boolean;
  type?: 'button' | 'submit';
  disabled?: boolean;
  onClick?: () => void;
};

export function Button({
  children,
  variant = 'primary',
  fullWidth,
  type = 'button',
  disabled,
  onClick,
}: ButtonProps) {
  return (
    <button
      className={classNameFor(variant, fullWidth)}
      type={type}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

type ButtonLinkProps = {
  children: ReactNode;
  href: string;
  variant?: Variant;
  onClick?: () => void;
};

export function ButtonLink({ children, href, variant = 'primary', onClick }: ButtonLinkProps) {
  return (
    <a className={classNameFor(variant)} href={href} onClick={onClick}>
      {children}
    </a>
  );
}
