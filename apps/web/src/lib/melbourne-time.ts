// Dates of a mock test with components are picked and shown as Melbourne wall-clock time,
// whatever zone the viewer is in. The offset is worked out for each date, so daylight saving is
// right on both sides of a change.

import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';

import { APP_CONFIG } from '@/constants';

const PARTS = new Intl.DateTimeFormat(APP_CONFIG.language, {
  timeZone: APP_CONFIG.timeZone,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hourCycle: 'h23',
});

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Month names differ between engines ("Sept"), so the number is read and named here.
const NUMBERS = new Intl.DateTimeFormat('en-US', {
  timeZone: APP_CONFIG.timeZone,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
});

const LONG_WEEKDAY = new Intl.DateTimeFormat(APP_CONFIG.language, {
  timeZone: APP_CONFIG.timeZone,
  weekday: 'long',
});

function parts(format: Intl.DateTimeFormat, date: Date): Record<string, string> {
  return Object.fromEntries(format.formatToParts(date).map((part) => [part.type, part.value]));
}

/** "Fri 8 Jan 2027, 5:00 pm" in Melbourne. */
export function formatMelbourne(iso: string): string {
  const date = new Date(iso);
  const { weekday } = parts(PARTS, date);
  const { day, month, year, hour, minute } = parts(NUMBERS, date);
  const clock = `${Number(hour) % 12 || 12}:${String(minute).padStart(2, '0')}`;
  const half = Number(hour) < 12 ? 'am' : 'pm';
  return `${weekday} ${day} ${MONTHS[Number(month) - 1]} ${year}, ${clock} ${half}`;
}

/** "Sunday 4 Jan, 11:59 pm" in Melbourne: a date a visitor reads without needing the year. */
export function formatMelbourneWhen(iso: string): string {
  const date = new Date(iso);
  const { weekday } = parts(LONG_WEEKDAY, date);
  const { day, month, hour, minute } = parts(NUMBERS, date);
  const clock = `${Number(hour) % 12 || 12}:${String(minute).padStart(2, '0')}`;
  const half = Number(hour) < 12 ? 'am' : 'pm';
  return `${weekday} ${day} ${MONTHS[Number(month) - 1]}, ${clock} ${half}`;
}

/** Minutes Melbourne is ahead of UTC at this instant. */
function offsetMinutes(instant: number): number {
  const { year, month, day, hour, minute } = parts(NUMBERS, new Date(instant));
  const wall = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
  return Math.round((wall - instant) / 60_000);
}

/** The ISO instant of a picker value read as Melbourne wall-clock time. */
export function melbourneToIso(value: Dayjs): string {
  const wall = Date.UTC(value.year(), value.month(), value.date(), value.hour(), value.minute());
  // Twice: the first guess may sit on the other side of a daylight saving change.
  let instant = wall - offsetMinutes(wall) * 60_000;
  instant = wall - offsetMinutes(instant) * 60_000;
  return new Date(instant).toISOString();
}

/** A picker value showing the Melbourne wall-clock time of an instant. */
export function isoToMelbourne(iso: string): Dayjs {
  const { year, month, day, hour, minute } = parts(NUMBERS, new Date(iso));
  const two = (text = '') => text.padStart(2, '0');
  return dayjs(`${year}-${two(month)}-${two(day)}T${two(hour)}:${two(minute)}:00`);
}
