"use client";

import { useCallback, useRef, type MouseEvent, type PointerEvent } from "react";

const MIN_SWIPE_PX = 56;
/** Ignore swipes that start on the left edge so iOS back-swipe still works. */
const EDGE_GUARD_PX = 24;

/**
 * Horizontal swipe on the calendar: left goes forward, right goes back —
 * the same mapping as the header arrows. Vertical movement is ignored so
 * the day/week time grid can still scroll.
 */
export function useSwipeNavigate(onPrevious: () => void, onNext: () => void) {
  const startX = useRef(0);
  const startY = useRef(0);
  const tracking = useRef(false);
  const suppressClick = useRef(false);

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;

      startX.current = event.clientX;
      startY.current = event.clientY;
      tracking.current = true;

      const finish = (up: globalThis.PointerEvent) => {
        window.removeEventListener("pointerup", finish);
        window.removeEventListener("pointercancel", cancel);

        if (!tracking.current) return;
        tracking.current = false;
        if (up.type !== "pointerup") return;

        const dx = up.clientX - startX.current;
        const dy = up.clientY - startY.current;

        if (startX.current < EDGE_GUARD_PX) return;
        if (Math.abs(dx) < MIN_SWIPE_PX) return;
        if (Math.abs(dx) <= Math.abs(dy)) return;

        suppressClick.current = true;
        if (dx < 0) onNext();
        else onPrevious();
      };

      const cancel = (up: globalThis.PointerEvent) => finish(up);

      window.addEventListener("pointerup", finish);
      window.addEventListener("pointercancel", cancel);
    },
    [onNext, onPrevious],
  );

  const onClickCapture = useCallback((event: MouseEvent<HTMLElement>) => {
    if (!suppressClick.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick.current = false;
  }, []);

  return { onPointerDown, onClickCapture };
}
