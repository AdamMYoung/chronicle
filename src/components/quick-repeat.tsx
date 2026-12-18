"use client";

import { useState } from "react";
import { Check, History, Plus } from "lucide-react";
import { toast } from "sonner";
import { deleteEntry, saveEntry, type FieldValue } from "@/lib/db";
import type { Tracker } from "@/lib/trackers";
import { scheduleAutoSync } from "@/lib/sync/google-drive";
import { useRepeatOptions, type RepeatOption } from "@/hooks/use-repeat";
import { cn } from "@/lib/utils";

/** Save a repeat straight away, with an Undo in the toast. */
export async function logRepeat(tracker: Tracker, option: RepeatOption) {
  const entry = await saveEntry({ type: tracker.id, at: new Date().toISOString(), values: { ...option.values } });
  scheduleAutoSync();
  toast.success(`Logged ${option.label}`, {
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
 * Buttons for the things this person logs most often. One-tap diaries
 * (medicines, drinks) save straight away; others fill in the form.
 */
export function QuickRepeat({ tracker, onFill }: { tracker: Tracker; onFill: (values: Record<string, FieldValue>) => void }) {
  const options = useRepeatOptions(tracker);
  const [picked, setPicked] = useState<string | null>(null);
  if (!tracker.repeat || options.length === 0) return null;
  const oneTap = tracker.repeat.oneTap;

  return (
    <section className="grid min-w-0 grid-cols-1 gap-2 rounded-2xl border bg-card p-3">
      <p className="flex items-center gap-2 text-sm font-medium">
        <History className="size-4 text-primary" />
        {oneTap ? "Log again in one tap" : "Start from a recent entry"}
      </p>
      <div className="flex min-w-0 flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            onClick={async () => {
              if (oneTap) {
                await logRepeat(tracker, o);
              } else {
                onFill(o.values);
                setPicked(o.key);
              }
            }}
            className={cn(
              "inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full border px-3.5 text-left text-sm font-medium transition-colors hover:bg-accent",
              picked === o.key && "border-primary bg-accent",
            )}
          >
            {oneTap ? <Plus className="size-3.5 shrink-0" /> : picked === o.key ? <Check className="size-3.5 shrink-0" /> : null}
            <span className="truncate">{o.label}</span>
          </button>
        ))}
      </div>
      {!oneTap && <p className="text-xs text-muted-foreground">Fills in the form with what you logged before. Change anything that&apos;s different.</p>}
    </section>
  );
}
