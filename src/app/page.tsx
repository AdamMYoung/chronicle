"use client";

import Link from "next/link";
import { ArrowRight, FileText, Lightbulb, Mic, ShieldCheck, X } from "lucide-react";
import { useEntries, useSetting } from "@/hooks/use-data";
import { todayKey, shiftDay, severityOf } from "@/lib/format";
import { getTracker } from "@/lib/trackers";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EntryRow } from "@/features/diary/entry-list";
import { DOT, TrackerTile, useVisibleTrackers } from "@/components/tracker-ui";
import { ReorderGrid } from "@/features/today/reorder-grid";
import { QuickAddToday } from "@/features/today/quick-add-today";

function Welcome({ onClose }: { onClose: () => void }) {
  return (
    <Card className="relative mb-6 border-primary/30 bg-secondary/60">
      <button onClick={onClose} aria-label="Dismiss" className="absolute top-3 right-3 rounded-md p-1 text-muted-foreground hover:bg-accent">
        <X className="size-4" />
      </button>
      <CardHeader>
        <CardTitle className="text-lg">Welcome to Chronicle</CardTitle>
        <CardDescription className="text-foreground/80">
          A free place to keep the symptom, food, stool, headache and other diaries doctors ask for, with a clear report to take to
          your appointment.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        <p className="flex gap-2">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            No account. Everything you log stays on this device. You can back it up to your own Google Drive or iCloud Drive.
            We never see it.
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Button render={<Link href="/settings/#diaries" />} nativeButton={false}>
            Choose your diaries
          </Button>
          <Button variant="outline" render={<Link href="/guides/which-diary/" />} nativeButton={false}>
            Which diary do I need?
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function WeekStrip() {
  const today = todayKey();
  const from = shiftDay(today, -6);
  const entries = useEntries({ from, to: today }) ?? [];
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(from, i));
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {days.map((d) => {
        const list = entries.filter((e) => e.day === d);
        const sev = Math.max(-1, ...list.map((e) => severityOf(e) ?? -1));
        const types = [...new Set(list.map((e) => e.type))];
        const label = new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { weekday: "narrow" });
        return (
          <Link
            key={d}
            href={`/calendar/#day=${d}`}
            className="flex flex-col items-center gap-1 rounded-xl border bg-card py-2 text-xs hover:bg-accent"
            aria-label={`${d}: ${list.length} entries`}
          >
            <span className="text-muted-foreground">{label}</span>
            <span
              className="grid size-8 place-items-center rounded-full text-sm font-semibold tabular-nums"
              style={sev >= 0 ? { background: `oklch(0.8 ${0.04 + sev * 0.012} ${190 - sev * 17} / 0.6)` } : undefined}
            >
              {new Date(`${d}T12:00:00`).getDate()}
            </span>
            <span className="flex h-1.5 gap-0.5">
              {types.slice(0, 4).map((t) => (
                <span key={t} className={`size-1.5 rounded-full ${DOT[getTracker(t)?.color ?? "chart-1"]}`} />
              ))}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export default function TodayPage() {
  const [welcomeDone, setWelcomeDone, loaded] = useSetting("welcomeDone");
  const { trackers, reorder } = useVisibleTrackers();
  const today = todayKey();
  const entries = useEntries({ from: today, to: today });
  const dateLabel = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <div className="mb-6">
        <p className="text-sm text-muted-foreground">{dateLabel}</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">How are you today?</h1>
      </div>

      {loaded && !welcomeDone && <Welcome onClose={() => setWelcomeDone(true)} />}

      <section className="mb-8 empty:hidden">
        <QuickAddToday visible={trackers.map((t) => t.id)} />
      </section>

      <section className="mb-8">
        <Link href="/voice/" className="group mb-4 flex items-center gap-3 rounded-2xl border bg-card p-4 hover:bg-accent">
          <Mic className="size-5 text-primary" />
          <span className="flex-1">
            <span className="block font-medium">Say or type what to log</span>
            <span className="block text-sm text-muted-foreground">&ldquo;Slept 6 hours, napped twice for 20 minutes&rdquo;. It fills in the forms for you to check.</span>
          </span>
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-muted-foreground">Quick log</h2>
          <Link href="/settings/#diaries" className="-my-2 flex min-h-11 items-center text-sm font-medium text-primary">
            Choose diaries
          </Link>
        </div>
        <ReorderGrid ids={trackers.map((t) => t.id)} onReorder={(ids) => void reorder(ids)} className="grid grid-cols-3 gap-2 lg:grid-cols-4" render={(id) => <TrackerTile tracker={getTracker(id)!} compact />} />
        <p className="mt-2 text-xs text-muted-foreground">Press and hold a diary, then drag it to move it.</p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section>
          <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Logged today</h2>
          <Card className="p-2 [--row-bg:var(--card)]">
            {entries === undefined ? null : entries.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">Nothing yet today. Even a quick &ldquo;how bad, 0–10&rdquo; helps build the picture.</p>
            ) : (
              <div className="grid grid-cols-1 gap-0.5">
                {entries.map((e) => (
                  <EntryRow key={e.id} entry={e} />
                ))}
              </div>
            )}
          </Card>
        </section>

        <aside className="grid content-start gap-4">
          <div>
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Last 7 days</h2>
            <WeekStrip />
          </div>
          <Link href="/report/" className="group flex items-center gap-3 rounded-2xl border bg-card p-4 hover:bg-accent">
            <FileText className="size-5 text-primary" />
            <span className="flex-1">
              <span className="block font-medium">Appointment coming up?</span>
              <span className="block text-sm text-muted-foreground">Make a one-page summary for your GP</span>
            </span>
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link href="/guides/being-heard/" className="group flex items-center gap-3 rounded-2xl border bg-card p-4 hover:bg-accent">
            <Lightbulb className="size-5 text-primary" />
            <span className="flex-1">
              <span className="block font-medium">Feeling fobbed off?</span>
              <span className="block text-sm text-muted-foreground">Practical ways to be heard</span>
            </span>
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </aside>
      </div>
    </>
  );
}
