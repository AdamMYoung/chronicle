"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useEntries } from "@/hooks/use-data";
import { TRACKERS, type TrackerId } from "@/lib/trackers";
import { readHistoryTypes, writeHistoryTypes } from "@/features/diary/history-view";
import { summarise } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/fields";
import { EntriesByDay } from "@/features/diary/entry-list";
import { PageHeader } from "@/components/tracker-ui";
import { DIARY_VIEWS, PageTabs } from "@/components/view-tabs";

const PAGE = 60;

export default function HistoryPage() {
  const [types, setTypes] = useState<TrackerId[]>([]);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [restored, setRestored] = useState(false);

  // Remember the chosen diaries on this device (never in the address). Any
  // ?types= or ?q= left in a link from an older version is removed.
  useEffect(() => {
    if (window.location.search) window.history.replaceState(window.history.state, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring saved state once, after hydration
    setTypes(readHistoryTypes(window.localStorage));
    setRestored(true);
  }, []);
  useEffect(() => {
    if (restored) writeHistoryTypes(types, window.localStorage);
  }, [types, restored]);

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
      <PageHeader title="History" description={
          <>
            <span className="pointer-coarse:hidden">Everything you&apos;ve logged, newest first. Click an entry to edit it, or the dots for more.</span>
            <span className="hidden pointer-coarse:inline">Tap to edit. Swipe left to delete, or right to log it again.</span>
          </>
        } />
      <PageTabs label="History" tabs={DIARY_VIEWS} current="/history/" />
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
          {query.trim() || types.length ? (
            <>
              <p>Nothing matches{query.trim() ? ` "${query.trim()}"` : ""}.</p>
              <Button
                variant="outline"
                className="mt-4 h-11"
                onClick={() => {
                  setQuery("");
                  setTypes([]);
                }}
              >
                Show everything
              </Button>
            </>
          ) : (
            <>
              <p>No entries yet.</p>
              <Button className="mt-4 h-11" render={<Link href="/log/" />} nativeButton={false}>
                Log your first entry
              </Button>
            </>
          )}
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
