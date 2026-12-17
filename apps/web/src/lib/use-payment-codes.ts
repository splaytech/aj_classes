// The signed-in person's payment codes, loaded after the page shows. Null while loading, and if
// they can't be read: the code card then simply isn't shown and the page works as before.

import { useEffect, useState } from 'react';

import { getMyPaymentCodes } from '@/services';
import type { MyPaymentCodes } from '@/services';

export function usePaymentCodes(): MyPaymentCodes | null {
  const [codes, setCodes] = useState<MyPaymentCodes | null>(null);

  useEffect(() => {
    let isMounted = true;
    void getMyPaymentCodes().then((result) => {
      if (isMounted && result.ok) setCodes(result.data);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  return codes;
}
