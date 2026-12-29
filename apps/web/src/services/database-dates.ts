// Postgres writes a date that never comes as "infinity" (a mock test with no closing date).
const NEVER = 'infinity';

/** The date, or null when there is none or it never comes. */
export function dateOrNull(value: string | null): string | null {
  return value === NEVER ? null : value;
}

export function isNever(value: string | null): boolean {
  return value === NEVER;
}
