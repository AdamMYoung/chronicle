"use client";

import { useSetting } from "./use-data";

/** Put a prompt away for some days. What's been put away long enough is forgotten. */
export function useSnooze() {
  const [snoozed, setSnoozed] = useSetting("snoozed");
  const snooze = (id: string, days: number) => {
    const now = Date.now();
    const live = Object.entries(snoozed).filter(([, until]) => until > now);
    return setSnoozed({ ...Object.fromEntries(live), [id]: now + days * 86_400_000 });
  };
  return { snoozed, snooze };
}
