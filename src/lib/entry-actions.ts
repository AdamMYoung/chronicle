"use client";

import { toast } from "sonner";
import { deleteEntry, restoreEntry, saveEntry, type Entry, type FieldValue } from "./db";
import { repeatFrom } from "./repeat";
import { scheduleAutoSync } from "./sync/google-drive";
import { getTracker, type Tracker } from "./trackers";

/** Delete straight away, with Undo. No "are you sure?" pop-up: Safari can block those. */
export async function removeEntry(entry: Entry) {
  const before = { ...entry };
  await deleteEntry(entry.id);
  scheduleAutoSync();
  toast.success(`${getTracker(entry.type)?.short ?? "Entry"} deleted`, {
    duration: 8000,
    action: {
      label: "Undo",
      onClick: async () => {
        await restoreEntry(before);
        scheduleAutoSync();
      },
    },
  });
}

/** Save a repeat straight away, with Undo. `minutesAgo` is for something that was forgotten at the time. */
export async function logRepeat(tracker: Tracker, option: { label: string; values: Record<string, FieldValue> }, minutesAgo = 0) {
  const at = new Date(Date.now() - minutesAgo * 60_000);
  const entry = await saveEntry({ type: tracker.id, at: at.toISOString(), values: { ...option.values } });
  scheduleAutoSync();
  const time = minutesAgo ? ` at ${at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : "";
  toast.success(`Logged ${option.label}${time}`, {
    action: {
      label: "Undo",
      onClick: async () => {
        await deleteEntry(entry.id);
        scheduleAutoSync();
      },
    },
  });
}

/**
 * What "log again" does for an entry. Medicines and drinks are saved at once;
 * other diaries open their form with the usual parts filled in, because how
 * bad it was has to be asked again. Null if there's nothing to repeat.
 */
export function againFor(entry: Entry): { label: string; now: boolean; run: (go: (href: string) => void) => void } | null {
  const tracker = getTracker(entry.type);
  if (!tracker?.repeat || (entry.type === "medication" && entry.values.reason === "stopped")) return null;
  const same = repeatFrom(tracker, entry);
  if (!same) return null;
  if (same.values.reason === "new") same.values.reason = "regular";
  const now = !!tracker.repeat.oneTap;
  return {
    now,
    label: now ? "Log again now" : "Log another like this",
    run: (go) => (now ? void logRepeat(tracker, same) : go(`/log/${entry.type}/#like=${entry.id}`)),
  };
}
