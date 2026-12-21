"use client";

import Link from "next/link";
import { Mic } from "lucide-react";
import { TRACKERS } from "@/lib/trackers";
import { PageHeader, TrackerTile, useVisibleTrackers } from "@/components/tracker-ui";

export default function LogPage() {
  const { trackers, loaded } = useVisibleTrackers();
  const hidden = TRACKERS.filter((t) => !trackers.includes(t));
  return (
    <>
      <PageHeader title="Log something" description="Pick a diary. Only the starred fields are needed. A quick entry is better than none." />
      <Link href="/voice/" className="mb-3 flex min-h-12 items-center gap-2 rounded-2xl border bg-card px-4 text-base font-medium hover:bg-accent">
        <Mic className="size-5 text-primary" /> Say or type what to log
      </Link>
      <div className="grid gap-3 sm:grid-cols-2">{loaded && trackers.map((t) => <TrackerTile key={t.id} tracker={t} />)}</div>
      {loaded && hidden.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer text-sm font-medium text-muted-foreground">
            {hidden.length} hidden {hidden.length === 1 ? "diary" : "diaries"}
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {hidden.map((t) => (
              <TrackerTile key={t.id} tracker={t} />
            ))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Choose which diaries appear in <Link href="/settings/" className="underline">Settings</Link>.
          </p>
        </details>
      )}
    </>
  );
}
