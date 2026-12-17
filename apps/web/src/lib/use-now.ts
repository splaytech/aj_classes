// The current time, ticking every second, for a clock on screen. Null while the page is being
// pre-rendered, so the saved HTML has no time in it.

import { useSyncExternalStore } from 'react';

const TICK_MS = 1000;

function subscribe(onTick: () => void): () => void {
  const timer = setInterval(onTick, TICK_MS);
  return () => clearInterval(timer);
}

const currentSecond = () => Math.floor(Date.now() / TICK_MS) * TICK_MS;

export function useNow(): Date | null {
  const milliseconds = useSyncExternalStore(subscribe, currentSecond, () => null);
  return milliseconds === null ? null : new Date(milliseconds);
}
