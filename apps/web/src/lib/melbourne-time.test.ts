import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import {
  formatMelbourne,
  formatMelbourneWhen,
  isoToMelbourne,
  melbourneToIso,
} from './melbourne-time';

describe('Melbourne wall-clock time', () => {
  it.each([
    ['2027-01-08T17:00', '2027-01-08T06:00:00.000Z'], // daylight saving, +11
    ['2027-07-09T17:00', '2027-07-09T07:00:00.000Z'], // standard time, +10
    ['2027-04-04T12:00', '2027-04-04T02:00:00.000Z'], // the day it ends
  ])('reads %s as %s and back', (wall, iso) => {
    expect(melbourneToIso(dayjs(wall))).toBe(iso);
    expect(isoToMelbourne(iso).format('YYYY-MM-DDTHH:mm')).toBe(wall);
  });

  it('writes a date the same way on every engine', () => {
    expect(formatMelbourne('2027-01-08T06:00:00Z')).toBe('Fri 8 Jan 2027, 5:00 pm');
    expect(formatMelbourne('2027-09-05T14:05:00Z')).toBe('Mon 6 Sep 2027, 12:05 am');
  });

  it('writes a date for visitors with the long weekday and no year', () => {
    expect(formatMelbourneWhen('2027-01-04T12:59:00Z')).toBe('Monday 4 Jan, 11:59 pm');
    expect(formatMelbourneWhen('2027-01-02T05:00:00Z')).toBe('Saturday 2 Jan, 4:00 pm');
  });
});
