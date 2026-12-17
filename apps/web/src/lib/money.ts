// Dollars on screen, whole cents in the database.

import { APP_CONFIG } from '@/constants';

const DOLLARS = new Intl.NumberFormat(APP_CONFIG.language, { style: 'currency', currency: 'AUD' });

/** "$330.00" from 33000 cents. */
export function formatCents(cents: number): string {
  return DOLLARS.format(cents / 100);
}

/**
 * Cents from what an admin typed: "330", "330.5", "$1,320.00". Null when it isn't an amount
 * (empty, letters, a negative, or more than two decimals).
 */
export function parseDollars(text: string): number | null {
  const cleaned = text.trim().replace(/^\$/, '').replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [dollars = '0', cents = ''] = cleaned.split('.');
  return Number(dollars) * 100 + Number(cents.padEnd(2, '0'));
}
