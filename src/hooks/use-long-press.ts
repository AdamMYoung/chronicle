"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { HOLD_MS, SLOP, buzz } from "@/lib/gestures";

/**
 * Lifting the finger after a hold can count as a tap on whatever is there by
 * then, which may be a button in the sheet the hold just opened. Swallow it.
 */
function swallowTap() {
  const click = (e: MouseEvent) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    done();
  };
  const done = () => {
    window.removeEventListener("click", click, true);
    window.removeEventListener("pointerdown", done, true);
  };
  window.addEventListener("click", click, true);
  // A new touch is a new tap.
  window.addEventListener("pointerdown", done, true);
}

/**
 * Press and hold, or right-click with a mouse. The tap that ends a hold is
 * swallowed, so holding a link never also follows it. Whatever a hold opens
 * must be reachable another way too.
 */
export function useLongPress(onHold: (() => void) | undefined) {
  const cb = useRef(onHold);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const from = useRef({ x: 0, y: 0 });
  const held = useRef(false);
  useEffect(() => {
    cb.current = onHold;
  });
  const stop = useCallback(() => clearTimeout(timer.current), []);
  useEffect(() => stop, [stop]);

  return useMemo(
    () => ({
      onPointerDown: (e: React.PointerEvent) => {
        held.current = false;
        stop();
        if (!cb.current || e.pointerType === "mouse" || !e.isPrimary) return;
        from.current = { x: e.clientX, y: e.clientY };
        timer.current = setTimeout(() => {
          held.current = true;
          buzz(15);
          swallowTap();
          cb.current?.();
        }, HOLD_MS);
      },
      onPointerMove: (e: React.PointerEvent) => {
        if (Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > SLOP) stop();
      },
      onPointerUp: stop,
      onPointerCancel: stop,
      onContextMenu: (e: React.MouseEvent) => {
        if (!cb.current) return;
        // Android sends this for a hold as well, and it must not open twice.
        e.preventDefault();
        stop();
        if (held.current) return;
        held.current = true;
        // A right-click has no tap after it, but a hold on Android might.
        if (e.button !== 2) swallowTap();
        cb.current();
      },
    }),
    [stop],
  );
}
