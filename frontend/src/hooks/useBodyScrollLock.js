import { useEffect } from 'react';

let activeLocks = 0;
let originalOverflow = '';

export default function useBodyScrollLock(enabled) {
  useEffect(() => {
    if (!enabled) return undefined;
    if (activeLocks === 0) originalOverflow = document.body.style.overflow;
    activeLocks += 1;
    document.body.style.overflow = 'hidden';

    return () => {
      activeLocks = Math.max(0, activeLocks - 1);
      if (activeLocks === 0) document.body.style.overflow = originalOverflow;
    };
  }, [enabled]);
}
