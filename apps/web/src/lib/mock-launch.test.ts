import { describe, expect, it } from 'vitest';

import { APP_CONFIG, MOCK_LAUNCH } from '@/constants';

import { isLaunchBarOn } from './mock-launch';

describe('isLaunchBarOn', () => {
  it('is on from the day it is announced until tests open, then off', () => {
    expect(isLaunchBarOn(new Date('2026-12-16T23:59:00+11:00'))).toBe(false);
    expect(isLaunchBarOn(new Date('2026-12-17T00:00:00+11:00'))).toBe(true);
    expect(isLaunchBarOn(new Date('2026-12-18T14:59:00+11:00'))).toBe(true);
    expect(isLaunchBarOn(new Date('2026-12-18T15:00:00+11:00'))).toBe(false);
  });

  it('is off at the date the public site screenshots are taken, so they do not change', () => {
    expect(isLaunchBarOn(new Date('2026-01-15T12:00:00+11:00'))).toBe(false);
  });

  it('opens on a Friday at 3 pm in Melbourne, as the words on the bar say', () => {
    const parts = new Intl.DateTimeFormat('en-AU', {
      timeZone: APP_CONFIG.timeZone,
      weekday: 'long',
      hour: 'numeric',
      hourCycle: 'h23',
    }).formatToParts(new Date(MOCK_LAUNCH.opensAt));
    const get = (type: string) => parts.find((part) => part.type === type)?.value;
    expect(get('weekday')).toBe('Friday');
    expect(get('hour')).toBe('15');
    expect(MOCK_LAUNCH.heading).toContain('Friday');
  });
});
