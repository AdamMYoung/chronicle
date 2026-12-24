"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { getTracker, type TrackerId } from "@/lib/trackers";
import { repeatFrom } from "@/lib/repeat";
import { useEntry } from "@/hooks/use-data";
import { useUrlParams } from "@/hooks/use-url-params";
import { Button } from "@/components/ui/button";
import { TrackerForm } from "@/features/diary/tracker-form";
import { TrackerIcon } from "@/components/tracker-ui";

export function LogClient({ type }: { type: TrackerId }) {
  const params = useUrlParams();
  if (!params) return null;
  return <Log key={params.toString()} type={type} params={params} />;
}

function Log({ type, params }: { type: TrackerId; params: URLSearchParams }) {
  const tracker = getTracker(type)!;
  const id = params.get("id");
  const like = params.get("like");
  const day = params.get("day");
  const entry = useEntry(id);
  const model = useEntry(like);
  const editing = !!id;

  if ((editing && entry === undefined) || (like && model === undefined)) return null; // loading from IndexedDB
  if (editing && !entry)
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
        <p>That entry isn&apos;t here any more.</p>
        <Button variant="outline" className="mt-4 h-11" render={<Link href="/history/" />} nativeButton={false}>
          Go to History
        </Button>
      </div>
    );

  // Another one like an old entry, or one for a day picked on the calendar.
  const values = model ? repeatFrom(tracker, model)?.values : undefined;
  const at = day && /^\d{4}-\d\d-\d\d$/.test(day) ? new Date(`${day}T12:00`).toISOString() : undefined;
  const start = values || at ? { values: values ?? {}, at } : undefined;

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

      <TrackerForm key={entry?.id ?? "new"} tracker={tracker} entry={entry ?? undefined} start={start} initialAllDay={params.get("allDay") === "1"} />
    </div>
  );
}
