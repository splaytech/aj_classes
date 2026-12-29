// The mock tests to announce on public pages. The pages are pre-rendered, so this can't be known
// at build time: it starts empty (no bar) and is set only once the live check says so.

import { useEffect, useState } from 'react';

import { getMockNotices } from '@/services';
import type { MockNotice } from '@/services';

export function useMockNotices(): MockNotice[] {
  const [notices, setNotices] = useState<MockNotice[]>([]);

  useEffect(() => {
    let isMounted = true;
    void getMockNotices().then((result) => {
      if (isMounted) setNotices(result);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  return notices;
}
