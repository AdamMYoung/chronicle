"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useEntries } from "@/hooks/use-data";
import { TRACKERS, type TrackerId } from "@/lib/trackers";
import { readHistoryView, writeHistoryView } from "@/lib/history-view";
import { summarise } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/fields";
import { EntriesByDay } from "@/components/entry-list";
import { PageHeader } from "@/components/tracker-ui";

const PAGE = 60;

export default function HistoryPage() {
  const [types, setTypes] = useState<TrackerId[]>([]);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [restored, setRestored] = useState(false);

  // Keep the chosen tabs and search across reloads and trips to other pages:
  // the address bar wins (so a link or reload is exact), then the last visit.
  useEffect(() => {
    const view = readHistoryView(window.location.search, window.localStorage);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring saved state once, after hydration
    setTypes(view.types);
    setQuery(view.query);
    setRestored(true);
  }, []);
  useEffect(() => {
    if (!restored) return;
    const qs = writeHistoryView({ types, query }, window.localStorage);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs}`);
  }, [types, query, restored]);
  const entries = useEntries({ types });

  const filtered = useMemo(() => {
    if (!entries) return [];
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) => `${summarise(e)} ${e.note ?? ""}`.toLowerCase().includes(q));
  }, [entries, query]);

  const toggle = (t: TrackerId) => setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  return (
    <>
      <PageHeader title="History" description="Everything you've logged, newest first. Tap an entry to edit it." />
      <div className="mb-6 grid gap-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search entries and notes" className="h-11 pl-9 text-base" />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip selected={types.length === 0} onClick={() => setTypes([])} className="shrink-0">
            All
          </Chip>
          {TRACKERS.map((t) => (
            <Chip key={t.id} selected={types.includes(t.id)} onClick={() => toggle(t.id)} className="shrink-0">
              {t.short}
            </Chip>
          ))}
        </div>
      </div>

      {entries === undefined ? null : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          <p>No entries yet.</p>
          <Button className="mt-4" render={<Link href="/log/" />} nativeButton={false}>
            Log your first entry
          </Button>
        </div>
      ) : (
        <>
          <EntriesByDay entries={filtered.slice(0, limit)} />
          {filtered.length > limit && (
            <div className="mt-6 flex justify-center">
              <Button variant="outline" onClick={() => setLimit((l) => l + PAGE)}>
                Show more
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}
