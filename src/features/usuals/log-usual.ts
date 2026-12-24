"use client";

import { toast } from "sonner";
import { deleteEntry, saveEntry } from "@/lib/db";
import type { StoredRecord } from "@/lib/records";
import { getTracker } from "@/lib/trackers";
import { plural } from "@/lib/format";
import { loggable } from "./usuals";

/** Save everything in it, now or a little earlier, with one Undo for all of it. */
export async function logUsual(usual: StoredRecord<"usual">, minutesAgo = 0) {
  const at = new Date(Date.now() - minutesAgo * 60_000).toISOString();
  const saved = await Promise.all(loggable(usual.data).map((i) => saveEntry({ type: getTracker(i.type)!.id, at, values: { ...i.values } })));
  toast.success(`Logged ${usual.data.name} (${plural(saved.length, "entry", "entries")})`, {
    action: { label: "Undo", onClick: () => void Promise.all(saved.map((e) => deleteEntry(e.id))) },
  });
}
