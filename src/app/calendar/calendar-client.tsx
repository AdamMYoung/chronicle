"use client";

import { useMemo, useRef, useState } from "react";
import { useLongPress } from "@/hooks/use-long-press";
import { EDGE, axisOf, buzz, pageTurn } from "@/lib/gestures";
import { LogSheet } from "@/features/diary/log-sheet";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useEntries } from "@/hooks/use-data";
import { useUrlParams } from "@/hooks/use-url-params";
import { TRACKERS, getTracker, type TrackerId } from "@/lib/trackers";
import { dayLabel, severityOf, todayKey } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/fields";
import { EntryRow } from "@/features/diary/entry-list";
import { DOT, PageHeader } from "@/components/tracker-ui";
import { DIARY_VIEWS, PageTabs } from "@/components/view-tabs";

const pad = (n: number) => String(n).padStart(2, "0");
const key = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

export function CalendarClient() {
  const params = useUrlParams();
  if (!params) return null;
  const day = params.get("day");
  return <Calendar initial={day && /^\d{4}-\d\d-\d\d$/.test(day) ? day : todayKey()} />;
}

function Calendar({ initial }: { initial: string }) {
  const [selected, setSelected] = useState(initial);
  const [cursor, setCursor] = useState(() => {
    const d = new Date(`${initial}T12:00:00`);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [types, setTypes] = useState<TrackerId[]>([]);

  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const firstDow = (new Date(cursor.y, cursor.m, 1).getDay() + 6) % 7; // Monday first
  const from = key(cursor.y, cursor.m, 1);
  const to = key(cursor.y, cursor.m, daysInMonth);
  const entries = useEntries({ from, to, types });
  const selectedEntries = useEntries({ from: selected, to: selected, types });

  const byDay = useMemo(() => {
    const map = new Map<string, { sev: number; types: Set<TrackerId>; count: number }>();
    for (const e of entries ?? []) {
      const cur = map.get(e.day) ?? { sev: -1, types: new Set(), count: 0 };
      cur.sev = Math.max(cur.sev, severityOf(e) ?? -1);
      cur.types.add(e.type);
      cur.count++;
      map.set(e.day, cur);
    }
    return map;
  }, [entries]);

  const [turned, setTurned] = useState(0);
  const shift = (delta: number) => {
    setTurned(delta);
    setCursor(({ y, m }) => {
      const d = new Date(y, m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  };
  const [logDay, setLogDay] = useState<string | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const logFor = (d: string) => {
    setSelected(d);
    setLogDay(d);
    setLogOpen(true);
  };

  // Swipe the month sideways. It follows the finger, then the next one comes in from that side.
  const month = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number; at: number; axis: "x" | "y" | null } | null>(null);
  const swiped = useRef(false);
  const holding = useRef<string | null>(null);
  const hold = useLongPress(() => holding.current && logFor(holding.current));
  const drag = (x: number, animate: boolean) => {
    if (!month.current) return;
    month.current.style.transition = animate ? "transform 200ms ease-out" : "none";
    month.current.style.transform = x ? `translateX(${x}px)` : "";
  };

  const monthName = new Date(cursor.y, cursor.m, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const today = todayKey();

  return (
    <>
      <PageHeader title="History" description="Darker days had higher symptom, pain or headache scores. Dots show which diaries you filled in." />
      <PageTabs label="History" tabs={DIARY_VIEWS} current="/calendar/" />

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Chip selected={types.length === 0} onClick={() => setTypes([])} className="shrink-0">
          All
        </Chip>
        {TRACKERS.map((t) => (
          <Chip key={t.id} selected={types.includes(t.id)} onClick={() => setTypes((p) => (p.includes(t.id) ? p.filter((x) => x !== t.id) : [...p, t.id]))} className="shrink-0">
            {t.short}
          </Chip>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="p-3 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <Button variant="ghost" size="icon-lg" aria-label="Previous month" onClick={() => shift(-1)}>
              <ChevronLeft />
            </Button>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold" aria-live="polite">
                {monthName}
              </h2>
              {!today.startsWith(from.slice(0, 7)) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const d = new Date();
                    setTurned(today > from ? 1 : -1);
                    setCursor({ y: d.getFullYear(), m: d.getMonth() });
                    setSelected(today);
                  }}
                >
                  Today
                </Button>
              )}
            </div>
            <Button variant="ghost" size="icon-lg" aria-label="Next month" onClick={() => shift(1)}>
              <ChevronRight />
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div
            className="touch-row -m-1 touch-pan-y overflow-hidden p-1"
            onPointerDown={(e) => {
              swiped.current = false;
              holding.current = (e.target as HTMLElement).closest<HTMLElement>("[data-day]")?.dataset.day ?? null;
              hold.onPointerDown(e);
              if (e.pointerType === "mouse" || !e.isPrimary || e.clientX < EDGE || e.clientX > window.innerWidth - EDGE) return;
              touch.current = { x: e.clientX, y: e.clientY, at: e.timeStamp, axis: null };
            }}
            onPointerMove={(e) => {
              hold.onPointerMove(e);
              const t = touch.current;
              if (!t || t.axis === "y") return;
              const dx = e.clientX - t.x;
              if (!t.axis) {
                t.axis = axisOf(dx, e.clientY - t.y);
                if (t.axis !== "x") return;
                swiped.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
              }
              drag(dx, false);
            }}
            onPointerUp={(e) => {
              hold.onPointerUp();
              const t = touch.current;
              touch.current = null;
              if (t?.axis !== "x") return;
              const turn = pageTurn(e.clientX - t.x, e.timeStamp - t.at, e.currentTarget.clientWidth);
              drag(0, !turn);
              if (!turn) return;
              buzz();
              shift(turn);
            }}
            onPointerCancel={() => {
              hold.onPointerCancel();
              touch.current = null;
              drag(0, true);
            }}
            onContextMenu={(e) => {
              holding.current = (e.target as HTMLElement).closest<HTMLElement>("[data-day]")?.dataset.day ?? null;
              if (holding.current) hold.onContextMenu(e);
            }}
            onClickCapture={(e) => {
              if (!swiped.current) return;
              swiped.current = false;
              e.preventDefault();
              e.stopPropagation();
            }}
          >
          <div ref={month}>
          <div key={from} className={cn("grid grid-cols-7 gap-1", turned && "animate-in fade-in-0 duration-200", turned > 0 ? "slide-in-from-right-12" : turned < 0 && "slide-in-from-left-12")}>
            {Array.from({ length: firstDow }, (_, i) => (
              <div key={`b${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const d = key(cursor.y, cursor.m, i + 1);
              const info = byDay.get(d);
              const sev = info?.sev ?? -1;
              return (
                <button
                  key={d}
                  data-day={d}
                  onClick={() => setSelected(d)}
                  aria-label={`${dayLabel(d)}, ${info?.count ?? 0} entries`}
                  aria-pressed={selected === d}
                  className={cn(
                    "flex aspect-square flex-col items-center justify-between rounded-lg border p-1 text-sm transition-colors outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-1.5",
                    selected === d && "ring-2 ring-primary",
                    d === today && "font-bold text-primary",
                    !info && "border-transparent bg-muted/40",
                  )}
                  style={sev >= 0 ? { background: `oklch(0.82 ${0.03 + sev * 0.012} ${190 - sev * 17} / ${0.35 + sev * 0.05})` } : undefined}
                >
                  <span className="tabular-nums">{i + 1}</span>
                  <span className="flex flex-wrap justify-center gap-0.5">
                    {[...(info?.types ?? [])].slice(0, 4).map((t) => (
                      <span key={t} className={`size-1.5 rounded-full ${DOT[getTracker(t)?.color ?? "chart-1"]}`} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
          </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Lower</span>
            {[0, 2, 4, 6, 8, 10].map((s) => (
              <span key={s} className="size-4 rounded" style={{ background: `oklch(0.82 ${0.03 + s * 0.012} ${190 - s * 17} / ${0.35 + s * 0.05})` }} />
            ))}
            <span>Higher severity</span>
          </div>
          <p className="mt-2 hidden text-xs text-muted-foreground pointer-coarse:block">Swipe to change month. Hold a day to log something on it.</p>
        </Card>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">{dayLabel(selected)}</h2>
            <Button variant="outline" className="h-10" onClick={() => logFor(selected)}>
              <Plus /> Log
            </Button>
          </div>
          <Card className="p-2 [--row-bg:var(--card)]">
            {!selectedEntries?.length ? (
              <p className="p-4 text-sm text-muted-foreground">Nothing logged this day.</p>
            ) : (
              selectedEntries.map((e) => <EntryRow key={e.id} entry={e} />)
            )}
          </Card>
        </section>
      </div>
      <LogSheet open={logOpen} onOpenChange={setLogOpen} day={logDay ?? undefined} />
    </>
  );
}
