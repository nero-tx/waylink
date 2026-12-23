import { useEffect, useRef, useState } from "react";

interface UseDelayedBusyOptions {
  delay?: number;
  minShow?: number;
}

export function useDelayedVisibility(
  busy: boolean,
  { delay = 150, minShow = 400 }: UseDelayedBusyOptions = {},
): boolean {
  const [show, setShow] = useState(false);

  const shownAt = useRef<number | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (busy && !show) {
      timer = setTimeout(() => {
        shownAt.current = Date.now();
        setShow(true);
      }, delay);
    }

    if (!busy && show) {
      const elapsed = shownAt.current ? Date.now() - shownAt.current : minShow;

      const remaining = Math.max(0, minShow - elapsed);

      timer = setTimeout(() => {
        shownAt.current = null;
        setShow(false);
      }, remaining);
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [busy, show, delay, minShow]);

  return show;
}
