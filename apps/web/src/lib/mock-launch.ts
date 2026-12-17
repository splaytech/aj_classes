// Whether the "mock tests go live on Friday" bar is showing: from the day it was announced until
// the moment tests open.

import { MOCK_LAUNCH } from '@/constants';

export function isLaunchBarOn(now: Date): boolean {
  return now >= new Date(MOCK_LAUNCH.announceFrom) && now < new Date(MOCK_LAUNCH.opensAt);
}
