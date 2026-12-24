"use client";

import { getSetting, setSetting } from "@/lib/db";
import { useSetting } from "@/hooks/use-data";

/** Timers live on this device and keep going while the app is closed: only the start is kept. */
export function useTimers() {
  const [timers] = useSetting("runningTimers");
  return {
    timers,
    timerFor: (type: string) => timers.find((t) => t.type === type),
    start: async (type: string) => setSetting("runningTimers", [...(await getSetting("runningTimers")).filter((t) => t.type !== type), { type, startedAt: Date.now() }]),
    clear: async (type: string) => setSetting("runningTimers", (await getSetting("runningTimers")).filter((t) => t.type !== type)),
  };
}
