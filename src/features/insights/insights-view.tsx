"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useEntries } from "@/hooks/use-data";
import { todayKey } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { RangePicker, useRange } from "@/components/range-picker";
import { PageHeader } from "@/components/tracker-ui";
import { ViewTabs } from "@/components/view-tabs";
import { BeforeAfter } from "./before-after";
import { Overview } from "./overview";
import { Patterns } from "./patterns";

const TABS = [
  { id: "overview", label: "Charts" },
  { id: "patterns", label: "Patterns" },
  { id: "compare", label: "Before and after" },
] as const;

export function InsightsView() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("overview");
  const [range, setRange] = useRange(28);
  const entries = useEntries(range);
  const everything = useEntries();
  // Appointments booked for later aren't days that have happened.
  const all = useMemo(() => everything?.filter((e) => e.day <= todayKey()), [everything]);
  if (!entries || !all) return null;

  if (all.length === 0) {
    return (
      <>
        <PageHeader title="Insights" />
        <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          <p>Charts and patterns appear here once you&apos;ve logged a few days.</p>
          <Button className="mt-4 h-11 px-4" render={<Link href="/log/" />} nativeButton={false}>
            Start logging
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Insights" description="Worked out on your device, to talk through with your doctor. Not a diagnosis." />
      <ViewTabs label="Insights" tabs={[...TABS]} value={tab} onChange={setTab} />
      {tab === "overview" && (
        <div className="grid gap-6">
          <RangePicker value={range} onChange={setRange} />
          <Overview entries={entries} all={all} range={range} />
        </div>
      )}
      {tab === "patterns" && <Patterns entries={all} />}
      {tab === "compare" && <BeforeAfter entries={all} />}
    </>
  );
}
