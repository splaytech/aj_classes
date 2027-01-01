// The year, for the footer. The pages are pre-rendered, so the saved HTML holds the year it was
// built in. React must first draw that same year, then the browser's: otherwise every public page
// built last year fails to match on 1 January and React draws the whole page again.

import { useSyncExternalStore } from 'react';

import { APP_CONFIG } from '@/constants';

const never = () => () => undefined;

export function useCurrentYear(): number {
  return useSyncExternalStore(
    never,
    () => new Date().getFullYear(),
    () => APP_CONFIG.build.year,
  );
}
