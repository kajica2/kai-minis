import { useEffect, useRef, useState } from "react";

// The same clock drives a conventional sequence and a guided phase. The
// identity changes even on restart, so a finished stage cannot expire twice.
export function useStageClock(
  identity: number,
  seconds: number,
  running: boolean,
) {
  const clock = useRef({ identity, ms: 0 });
  const [stamp, update] = useState({ identity, elapsed: 0 });
  const elapsed = stamp.identity === identity ? stamp.elapsed : 0;
  const remaining = Math.max(0, Math.ceil(seconds - elapsed));
  const expired = seconds > 0 && remaining === 0;
  useEffect(() => {
    if (clock.current.identity !== identity)
      clock.current = { identity, ms: 0 };
    if (!running || expired) return;
    const current = clock.current;
    let last = performance.now();
    function accumulate() {
      const now = performance.now();
      current.ms += Math.max(0, now - last);
      last = now;
    }
    const timer = window.setInterval(() => {
      accumulate();
      const elapsed = Math.floor(current.ms / 1000);
      update((prev) =>
        prev.identity === identity && prev.elapsed === elapsed
          ? prev
          : { identity, elapsed },
      );
    }, 250);
    return () => {
      clearInterval(timer);
      accumulate();
    };
  }, [running, expired, identity]);
  return { elapsed, remaining, expired };
}
