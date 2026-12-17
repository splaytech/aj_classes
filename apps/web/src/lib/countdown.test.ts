import { describe, expect, it } from 'vitest';

import { remainingInWords, splitRemaining } from './countdown';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe('splitRemaining', () => {
  it('splits into days, hours, minutes and seconds', () => {
    expect(splitRemaining(DAY + 4 * HOUR + 32 * MINUTE + 10_000)).toEqual({
      days: 1,
      hours: 4,
      minutes: 32,
      seconds: 10,
    });
  });

  it('is all zero at and after the moment', () => {
    expect(splitRemaining(0)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
    expect(splitRemaining(-5000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });

  it('drops the part of a second left over', () => {
    expect(splitRemaining(1999).seconds).toBe(1);
  });
});

describe('remainingInWords', () => {
  it('names days, hours and minutes, singular or plural', () => {
    expect(remainingInWords(splitRemaining(DAY + HOUR + MINUTE))).toBe('1 day 1 hour 1 minute');
    expect(remainingInWords(splitRemaining(2 * DAY + 4 * HOUR + 32 * MINUTE))).toBe(
      '2 days 4 hours 32 minutes',
    );
  });

  it('leaves out units that lead with nothing', () => {
    expect(remainingInWords(splitRemaining(3 * HOUR + 5 * MINUTE))).toBe('3 hours 5 minutes');
    expect(remainingInWords(splitRemaining(9 * MINUTE))).toBe('9 minutes');
  });
});
