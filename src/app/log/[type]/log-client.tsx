"use client";

import { useSearchParams } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { getTracker, type TrackerId } from "@/lib/trackers";
import { useEntry } from "@/hooks/use-data";
import { TrackerForm } from "@/components/tracker-form";
import { TrackerIcon } from "@/components/tracker-ui";

export function LogClient({ type }: { type: TrackerId }) {
  const tracker = getTracker(type)!;
  const params = useSearchParams();
  const id = params.get("id");
  const entry = useEntry(id);
  const editing = !!id;

  if (editing && entry === undefined) return null; // loading from IndexedDB

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-start gap-3">
        <TrackerIcon tracker={tracker} className="size-12" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{editing ? `Edit ${tracker.short.toLowerCase()} entry` : tracker.name}</h1>
          <p className="text-muted-foreground">{tracker.description}</p>
        </div>
      </div>

      <details className="group mb-6 rounded-xl border bg-secondary/50 p-4">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium">
          Why doctors ask for this{tracker.duration ? ` · ${tracker.duration}` : ""}
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <p className="mt-2 text-sm text-muted-foreground">{tracker.why}</p>
      </details>

      <TrackerForm key={entry?.id ?? "new"} tracker={tracker} entry={entry ?? undefined} initialAllDay={params.get("allDay") === "1"} />
    </div>
  );
}
