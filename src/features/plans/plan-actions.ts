"use client";

import { toast } from "sonner";
import { getSetting, setSetting } from "@/lib/db";
import { todayKey } from "@/lib/format";
import { removeRecord, restoreRecord, saveRecord, type StoredRecord } from "@/lib/records";
import type { Program } from "./programs";

type Plan = StoredRecord<"plan">;

/** Start today, and switch on the diaries it needs. */
export async function startPlan(program: Program) {
  const hidden = await getSetting("hiddenTrackers");
  if (program.trackers.some((t) => hidden.includes(t))) await setSetting("hiddenTrackers", hidden.filter((t) => !(program.trackers as string[]).includes(t)));
  await saveRecord("plan", { program: program.id, start: todayKey() });
}

/** Say there was nothing to log on some days, which is worth knowing too. */
export async function markClear(plan: Plan, days: string[], label: string) {
  await saveRecord("plan", { ...plan.data, clear: [...new Set([...(plan.data.clear ?? []), ...days])].sort() }, plan.id);
  toast.success(label, { action: { label: "Undo", onClick: () => void saveRecord("plan", plan.data, plan.id) } });
}

export const endPlan = (plan: Plan, ended: string) => saveRecord("plan", { ...plan.data, ended }, plan.id);

export async function deletePlan(plan: Plan) {
  await removeRecord(plan.id);
  toast.success("Plan stopped. Your entries are still there.", { duration: 8000, action: { label: "Undo", onClick: () => void restoreRecord(plan) } });
}
