"use client";

import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

function subscribe(tick: () => void) {
  const timer = setInterval(tick, 15_000);
  // A home-screen app can sit in the background past midnight.
  document.addEventListener("visibilitychange", tick);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", tick);
  };
}
const minute = () => Math.floor(Date.now() / MINUTE) * MINUTE;

/**
 * The time to the minute, kept up to date. Null in the pre-built page, which
 * was made on another day: show nothing that depends on the clock until then.
 */
export function useNow(): Date | null {
  const ms = useSyncExternalStore(subscribe, minute, () => 0);
  return ms ? new Date(ms) : null;
}
