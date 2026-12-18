"use client";

import { Plus } from "lucide-react";
import { TRACKER_MAP, type Tracker } from "@/lib/trackers";
import { useRepeatOptions } from "@/hooks/use-repeat";
import { logRepeat } from "./quick-repeat";
import { TrackerIcon } from "./tracker-ui";

function Row({ tracker, title }: { tracker: Tracker; title: string }) {
  const options = useRepeatOptions(tracker, 6);
  if (!options.length) return null;
  return (
    <div className="grid gap-2">
      <p className="flex items-center gap-2 text-sm font-medium">
        <TrackerIcon tracker={tracker} className="size-7 rounded-lg [&_svg]:size-4" />
        {title}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            onClick={() => logRepeat(tracker, o)}
            className="inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-full border bg-card px-3.5 text-sm font-medium transition-colors hover:bg-accent"
          >
            <Plus className="size-3.5 shrink-0" />
            <span className="truncate">{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** One-tap logging for medicines and drinks someone has logged before. */
export function QuickAddToday({ visible }: { visible: string[] }) {
  const showMeds = visible.includes("medication");
  const showDrinks = visible.includes("bladder");
  if (!showMeds && !showDrinks) return null;
  return (
    <div className="grid gap-4 empty:hidden">
      {showMeds && <Row tracker={TRACKER_MAP.medication} title="Took a medicine?" />}
      {showDrinks && <Row tracker={TRACKER_MAP.bladder} title="Had a drink?" />}
    </div>
  );
}
