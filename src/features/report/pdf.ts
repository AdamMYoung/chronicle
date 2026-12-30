/**
 * The report as a PDF file, made on the device. It has the same pages as the
 * report on screen: the front page, the detail, then every entry. Loaded only
 * when someone asks for it.
 */
import type { Entry } from "@/lib/db";
import { BODY_MAP, HEAD_MAP } from "@/lib/body-map";
import { formatMl } from "@/lib/drinks";
import { addedLater, dayGap, dayLabel, entryRows, plural, timeLabel } from "@/lib/format";
import { CARE_TRACKERS, TRACKERS } from "@/lib/trackers";
import { rangeLabel, resultText } from "@/features/results/series";
import { SYMPTOM_SOURCES, reportDetails } from "./detail-data";
import { PdfPage, type Fonts } from "./pdf-page";
import type { Cut, Summary } from "./summary";

export interface ReportOptions {
  entries: Entry[];
  summary: Summary;
  name: string;
  range: { from: string; to: string };
  details: boolean;
  diary: boolean;
}

const outOf10 = (n: number | undefined) => (n === undefined ? "–" : `${n}/10`);
const more = (n: number) => (n ? `(and ${n} more, in the detail)` : "");

function frontPage(p: PdfPage, { summary: s, name, range }: ReportOptions) {
  p.text(`Symptom diary summary${name ? `: ${name}` : ""}`, { size: 16, bold: true, gap: 0.5 });
  p.text(
    `${dayLabel(range.from)} to ${dayLabel(range.to)}. Entries on ${s.days} of ${dayGap(range.from, range.to) + 1} days${s.addedLater ? `, ${plural(s.addedLater, "entry", "entries")} added on a later day` : ""}. Patient-recorded, saved ${new Date().toLocaleDateString("en-GB")}.`,
    { size: 9, grey: true, gap: 2 },
  );
  if (s.questions.shown.length) p.box(`What I'd like from today${s.questions.more ? ` (and ${s.questions.more} more)` : ""}`, s.questions.shown);
  if (s.impact.length) {
    p.heading("How it affects my life");
    p.list(s.impact);
  }
  if (s.symptoms.shown.length) {
    p.heading("Main symptoms", { note: more(s.symptoms.more) });
    p.table(["Symptom", "Days", "Average", "Worst"], s.symptoms.shown.map((x) => [x.label, String(x.days), outOf10(x.avg), outOf10(x.max)]), { right: [1, 2, 3] });
  }
  if (s.lines.length) {
    p.heading("At a glance");
    p.table(null, s.lines.map((l) => [l.title, l.text]), { widths: { 0: 42 }, bold: [0] });
  }
  const pairs = (title: string, list: Cut<{ name: string; text: string }>) => {
    if (!list.shown.length) return;
    p.heading(title, { note: more(list.more) });
    p.table(null, list.shown.map((x) => [x.name, x.text]), { widths: { 0: 62 }, bold: [0] });
  };
  pairs("Medicines and supplements", s.medicines);
  pairs("Latest test results", s.results);
}

function details(p: PdfPage, { entries, range }: ReportOptions) {
  const r = reportDetails(entries, range.from, range.to);
  const big = { size: 13 };
  p.newPage();
  p.text("The detail behind the summary", { size: 9, grey: true });

  if (r.impact.recordedDays) {
    p.heading("Impact on daily life", big);
    p.stats([
      ["Days slowed down", r.impact.slowed],
      ["Days stopped some things", r.impact.some],
      ["Days stopped most things", r.impact.most],
      ["Days unable to do anything", r.impact.all],
    ]);
  }
  if (r.life.length) {
    p.heading("What I couldn't do", big);
    p.list(r.life);
  }
  if (r.symptoms.length) {
    p.heading("Symptoms", big);
    p.table(["Symptom", "Days", "Average severity", "Worst"], r.symptoms.map((s) => [s.label, `${s.days} of ${r.days}`, outOf10(s.avg), outOf10(s.max)]), { right: [1, 2, 3] });
    p.text(SYMPTOM_SOURCES, { size: 8, grey: true });
  }
  if (r.headache.length) {
    p.heading("Headaches", big);
    p.table(
      ["Month", "Headache days", "Paracetamol / aspirin / NSAID days", "Triptan / combination / opioid days"],
      r.headache.map((m) => [m.label, String(m.headacheDays), String(m.simpleDays), String(m.strongDays)]),
      { right: [1, 2, 3] },
    );
    p.text("Partial months are counted only for the days inside the selected period.", { size: 8, grey: true });
    if (Object.keys(r.headAt).length) {
      p.room(60);
      p.text("Where the headaches were", { bold: true });
      p.heatMap(HEAD_MAP, r.headAt);
      p.text(`Left side only: ${r.sides.left} · Right side only: ${r.sides.right} · Both sides: ${r.sides.both} · Middle: ${r.sides.centre}`);
    }
  }
  if (Object.keys(r.painAt).length) {
    p.room(105);
    p.heading("Where it hurts", big);
    p.heatMap(BODY_MAP, r.painAt);
  }
  if (r.bowel.total) {
    p.heading("Bowel habit (Bristol Stool Scale)", big);
    p.stats([
      ["Bowel movements logged", r.bowel.total],
      ["Average per day logged", r.bowel.perDay ?? "–"],
      ["With urgency", r.bowel.urgent],
      ["Needed fingers to help", r.bowel.fingers],
      ["With blood", r.bowel.blood],
    ]);
    p.text(r.bowel.counts.filter((c) => c.n).map((c) => `${c.type}: ${c.n}`).join(" · "));
  }
  if (r.period.bleedingDays) {
    p.heading("Periods", big);
    p.stats([
      ["Bleeding days", r.period.bleedingDays],
      ["Heavy / flooding days", r.period.heavyDays],
      ["Days with large clots", r.period.largeClots],
      ["Worst pain", outOf10(r.period.maxPain)],
    ]);
    if (r.period.starts.length) p.text(`Period start dates: ${r.period.starts.map(dayLabel).join(", ")}`);
  }
  if (r.drinks.loggedDays) {
    p.heading("Drinks", big);
    p.stats([
      ["Days with drinks logged", r.drinks.loggedDays],
      ["Average total a day", formatMl(Math.round(r.drinks.avgTotal ?? 0))],
      ["Average water a day", formatMl(Math.round(r.drinks.avgWater ?? 0))],
      ["Tea, coffee or energy drinks a day", r.drinks.avgCaffeinated ?? 0],
    ]);
  }
  const rest: [string, string | number][] = [];
  if (r.naps.count) rest.push(["Naps logged", r.naps.count], ["Days with a nap", r.naps.days]);
  if (r.naps.avgMins !== undefined) rest.push(["Average nap", `${r.naps.avgMins} min`]);
  if (r.recapOverall !== undefined) rest.push([`Average day rating (${plural(r.recapDays, "day")})`, outOf10(r.recapOverall)]);
  if (rest.length) {
    p.heading("Naps & daily recap", big);
    p.stats(rest);
  }
  const sleep: [string, string | number][] = [];
  if (r.sleep !== undefined) sleep.push(["Average sleep", `${r.sleep} h`]);
  if (r.energy !== undefined) sleep.push(["Average energy", outOf10(r.energy)], ["Days with a moderate/severe crash", r.crashes]);
  if (sleep.length) {
    p.heading("Sleep & energy", big);
    p.stats(sleep);
  }
  if (r.meds.length) {
    p.heading("Medicines & supplements", big);
    p.table(
      ["Name", "Dates", "Helped?", "Side effects"],
      r.meds.map((m) => [`${m.name} ${m.dose ?? ""}`.trim(), `${m.first === m.last ? m.first : `${m.first} to ${m.last}`} (${m.times}×)`, m.effects.at(-1) ?? "–", [...new Set(m.side)].join("; ") || "–"]),
      { widths: { 0: 55, 1: 58, 2: 28 } },
    );
  }
  if (r.results.length) {
    p.heading("Test results", big);
    p.table(["Test", "Date", "Result", "Lab's range"], r.results.flatMap((s) => s.points.map((x) => [s.name, dayLabel(x.day), resultText(s, x), rangeLabel(x) || "–"])), { widths: { 0: 45, 1: 35, 3: 32 } });
  }
  if (r.appts.length) {
    p.heading("Appointments & tests", big);
    p.table(null, r.appts.map((a) => [dayLabel(a.day), entryRows(a).map((row) => `${row.label}: ${row.value}`).join("\n")]), { widths: { 0: 35 }, bold: [0] });
  }
}

/** Every entry, by diary. Appointments and results are already listed in full before this. */
function fullDiary(p: PdfPage, { entries }: ReportOptions) {
  const kept = TRACKERS.filter((t) => !CARE_TRACKERS.includes(t.id)).map((t) => ({ t, list: entries.filter((e) => e.type === t.id).reverse() })).filter((x) => x.list.length);
  if (!kept.length) return;
  p.newPage();
  p.text("Full diary", { size: 14, bold: true });
  for (const { t, list } of kept) {
    p.heading(t.name, { note: `(${list.length})` });
    p.table(
      null,
      list.map((e) => [`${e.day} ${timeLabel(e.at, e.allDay)}`, entryRows(e).map((row) => `${row.label}: ${row.value}`).join(" · ") + (addedLater(e) ? " (added later)" : "")]),
      { widths: { 0: 34 }, size: 8 },
    );
  }
}

export function buildReport(options: ReportOptions, fonts: Fonts): PdfPage {
  const page = (zoom: number) => {
    const p = new PdfPage(fonts, `Symptom diary ${options.range.from} to ${options.range.to}`, zoom);
    frontPage(p, options);
    return p;
  };
  // The front page is always one side of A4. A very full one is made a little smaller to fit.
  let p = page(1);
  for (const zoom of [0.92, 0.85, 0.78, 0.7]) {
    if (p.doc.getNumberOfPages() === 1) break;
    p = page(zoom);
  }
  p.zoom = 1;
  if (options.details) details(p, options);
  if (options.diary) fullDiary(p, options);
  p.finish("Recorded by the patient using Chronicle, a free symptom diary. Not a clinical assessment.");
  return p;
}

async function fontData(url: URL): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Font: ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

/** `missingLetters` means some writing couldn't be shown, so printing is the better way. */
export async function reportPdf(options: ReportOptions): Promise<{ file: File; missingLetters: boolean }> {
  const [regular, bold] = await Promise.all([fontData(new URL("./fonts/NotoSans-Regular.ttf", import.meta.url)), fontData(new URL("./fonts/NotoSans-Bold.ttf", import.meta.url))]);
  const page = buildReport(options, { regular, bold });
  const { from, to } = options.range;
  return { file: new File([page.doc.output("blob")], `chronicle-report-${from}-to-${to}.pdf`, { type: "application/pdf" }), missingLetters: page.missingLetters };
}
