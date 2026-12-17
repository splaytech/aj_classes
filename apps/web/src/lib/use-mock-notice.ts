// The mock test to announce on public pages. The pages are pre-rendered, so this can't be known
// at build time: it starts as null (no bar) and is set only once the live check says so.

import { useEffect, useState } from 'react';

import { getMockNotice } from '@/services';
import type { MockNotice } from '@/services';

export function useMockNotice(): MockNotice | null {
  const [notice, setNotice] = useState<MockNotice | null>(null);

  useEffect(() => {
    let isMounted = true;
    void getMockNotice().then((result) => {
      if (isMounted) setNotice(result);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  return notice;
}
