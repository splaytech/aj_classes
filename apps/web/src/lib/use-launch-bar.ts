// Whether to show the launch bar. The pages are pre-rendered, so the saved HTML is built with the
// server snapshot (off) and the browser decides after it shows: the saved pages never contain
// the bar. The date is read once; it does not tick.

import { useSyncExternalStore } from 'react';

import { isLaunchBarOn } from './mock-launch';

const never = () => () => undefined;

export function useLaunchBar(): boolean {
  return useSyncExternalStore(
    never,
    () => isLaunchBarOn(new Date()),
    () => false,
  );
}
