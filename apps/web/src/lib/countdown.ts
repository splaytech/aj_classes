// Time left until a moment, split for a clock face, and in words for a screen reader.

export type Remaining = { days: number; hours: number; minutes: number; seconds: number };

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Whole days, hours, minutes and seconds left. Zero once the moment has passed. */
export function splitRemaining(milliseconds: number): Remaining {
  const left = Math.max(0, milliseconds);
  return {
    days: Math.floor(left / DAY),
    hours: Math.floor((left % DAY) / HOUR),
    minutes: Math.floor((left % HOUR) / MINUTE),
    seconds: Math.floor((left % MINUTE) / SECOND),
  };
}

function plural(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

/** "1 day 4 hours 32 minutes": no seconds (it would change every second) and no empty lead units. */
export function remainingInWords({ days, hours, minutes }: Remaining): string {
  const parts = [
    days > 0 ? plural(days, 'day') : '',
    days > 0 || hours > 0 ? plural(hours, 'hour') : '',
    plural(minutes, 'minute'),
  ];
  return parts.filter(Boolean).join(' ');
}
