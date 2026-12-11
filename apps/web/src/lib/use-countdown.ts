// Seconds left, ticking down once a second from the figure the database gave. Worked out from a
// deadline, so a sleeping tab or a slow timer can't stretch the test.

import { useEffect, useState } from 'react';

export function useCountdown(secondsAtStart: number | null): number | null {
  const [left, setLeft] = useState(secondsAtStart);

  useEffect(() => {
    if (secondsAtStart === null) return;
    const deadline = Date.now() + secondsAtStart * 1000;
    const timer = setInterval(() => {
      setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsAtStart]);

  return left;
}
