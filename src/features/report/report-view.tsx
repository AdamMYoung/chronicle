"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, FileDown, LoaderCircle, Printer, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { useEntries, useSettingInput } from "@/hooks/use-data";
import { useUrlParams } from "@/hooks/use-url-params";
import { saveFile } from "@/lib/download";
import { todayKey } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Disclosure } from "@/components/disclosure";
import { RangePicker, useRange } from "@/components/range-picker";
import { PageHeader } from "@/components/tracker-ui";
import { QuestionList, useQuestions } from "@/features/appointments/questions";
import { downloadCsv } from "./csv";
import { ReportDetails } from "./details";
import { FrontPage } from "./front-page";
import { FullDiary } from "./full-diary";
import { summariseForDoctor } from "./summary";

const DAY = /^\d{4}-\d\d-\d\d$/;

/** A front page to hand over, then the detail behind it, in one document. */
export function ReportView() {
  const params = useUrlParams();
  const [range, setRange] = useRange(56);
  const entries = useEntries(range);
  const [name, setName] = useSettingInput("reportName");
  const { raw } = useQuestions();
  const [details, setDetails] = useState(true);
  const [diary, setDiary] = useState(true);
  const [making, setMaking] = useState(false);

  // A diary plan links here with its own dates.
  const [from, to] = [params?.get("from"), params?.get("to")];
  useEffect(() => {
    if (from && to && DAY.test(from) && DAY.test(to) && from <= to) setRange({ from, to });
  }, [from, to, setRange]);

  // Something booked for later isn't part of what happened.
  const list = useMemo(() => entries?.filter((e) => e.day <= todayKey()), [entries]);
  const summary = useMemo(() => (list ? summariseForDoctor(list, raw) : null), [list, raw]);
  if (!list || !summary) return null;

  const downloadPdf = async () => {
    setMaking(true);
    try {
      const { reportPdf } = await import("./pdf");
      const { file, missingLetters } = await reportPdf({ entries: list, summary, name, range, details, diary });
      await saveFile(file);
      if (missingLetters) toast.warning("Some letters couldn't be shown in the PDF, and have a question mark instead. Print keeps them.", { duration: 10_000 });
    } catch {
      toast.error("The PDF couldn't be made. Try Print instead.");
    } finally {
      setMaking(false);
    }
  };

  return (
    <>
      <div className="no-print">
        <PageHeader title="GP report" description="The first page is a summary your doctor can read in a minute or two. The detail follows it.">
          <div className="flex flex-wrap gap-2">
            <Button className="h-11 px-4 text-base" onClick={() => void downloadPdf()} disabled={!list.length || making}>
              {making ? <LoaderCircle className="animate-spin" /> : <FileDown />} {making ? "Making your PDF" : "Download PDF"}
            </Button>
            <Button variant="outline" className="h-11 px-4 text-base" onClick={() => window.print()} disabled={!list.length}>
              <Printer /> Print
            </Button>
          </div>
        </PageHeader>
        <div className="mb-6 grid gap-3">
          <div className="rounded-2xl border bg-card p-4">
            <RangePicker value={range} onChange={setRange} />
          </div>
          <Disclosure id="options" icon={SlidersHorizontal} title="Questions, name and what's included" text={[details && "detail", diary && "every entry"].filter(Boolean).length ? `Front page, plus ${[details && "detail", diary && "every entry"].filter(Boolean).join(" and ")}` : "Front page only"}>
            <div className="grid gap-2">
              <h3 className="font-medium">What I want to ask</h3>
              <QuestionList />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="name">Name on the report (optional, saved on this device)</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jane Doe" className="h-11 max-w-md text-base" />
            </div>
            <div className="grid gap-1">
              <label className="flex min-h-11 items-center gap-3">
                <Switch checked={details} onCheckedChange={setDetails} /> Detailed breakdown after the front page
              </label>
              <label className="flex min-h-11 items-center gap-3">
                <Switch checked={diary} onCheckedChange={setDiary} /> Every diary entry at the end
              </label>
            </div>
            <Button variant="outline" className="h-11 justify-self-start px-4" onClick={() => downloadCsv(list, range.from, range.to)} disabled={!list.length}>
              <Download /> Save as a spreadsheet (CSV)
            </Button>
          </Disclosure>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">Nothing logged in this period.</div>
      ) : (
        <article className="rounded-2xl border bg-card p-4 sm:p-8 print:border-0 print:p-0">
          <FrontPage summary={summary} name={name} range={range} />
          {details && (
            <div className="print-break mt-10 border-t-4 pt-2 print:mt-0 print:border-0 print:pt-0">
              <p className="text-sm text-muted-foreground">The detail behind the summary</p>
              <ReportDetails entries={list} range={range} />
            </div>
          )}
          {diary && (
            <>
              <p className="no-print mt-8 rounded-xl bg-muted p-4 text-sm">All {list.length} diary entries are added after this when you print or download the PDF. On screen, they&apos;re in History.</p>
              <div className="hidden print:block">
                <FullDiary entries={list} />
              </div>
            </>
          )}
        </article>
      )}
    </>
  );
}
