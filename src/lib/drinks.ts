/**
 * Drinks: quick-add defaults and daily totals.
 * Bladder diary drinks count towards total fluid too.
 */
import type { Entry } from "./db";
import { shiftDay } from "./format";
import { TRACKER_MAP } from "./trackers";

export const CAFFEINATED = ["coffee", "tea", "energy"];

/** The buttons on Today. Amounts are typical, and editable afterwards. */
export const QUICK_DRINKS = [
  { type: "water", label: "Water", amount: 250, size: "glass" },
  { type: "coffee", label: "Coffee", amount: 300, size: "mug" },
  { type: "tea", label: "Tea", amount: 300, size: "mug" },
] as const;

export interface DrinkTotals {
  water: number;
  total: number;
  caffeinated: number;
  alcohol: number;
  counts: Record<string, number>;
}

/** How many drinks an entry covers. Older entries have no count, which means one. */
export function drinkCount(e: Entry) {
  const n = e.values.count;
  return typeof n === "number" && n >= 1 ? Math.round(n) : 1;
}

/** What a drink was, in the drinks diary's words. The bladder diary has it as text, so only an exact match is used. */
function drinkType(e: Entry): string {
  if (e.type === "drink") return String(e.values.type ?? "other");
  const said = String(e.values.drinkType ?? "").trim().toLowerCase();
  const field = TRACKER_MAP.drink.fields.find((f) => f.id === "type")!;
  return ("options" in field && field.options.find((o) => o.value === said || o.label.toLowerCase() === said)?.value) || "other";
}

export function drinkTotals(entries: Entry[]): DrinkTotals {
  const t: DrinkTotals = { water: 0, total: 0, caffeinated: 0, alcohol: 0, counts: {} };
  for (const e of entries) {
    const ml = typeof e.values.amount === "number" ? e.values.amount : typeof e.values.volume === "number" ? e.values.volume : 0;
    if (e.type === "drink" || (e.type === "bladder" && e.values.kind === "drink")) {
      const type = drinkType(e);
      const n = drinkCount(e);
      t.counts[type] = (t.counts[type] ?? 0) + n;
      t.total += ml;
      if (type === "water") t.water += ml;
      if (CAFFEINATED.includes(type)) t.caffeinated += n;
      if (type === "alcohol") t.alcohol += n;
    }
  }
  return t;
}

export function formatMl(ml: number) {
  return ml >= 1000 ? `${(ml / 1000).toFixed(1).replace(/\.0$/, "")} L` : `${ml} ml`;
}

/** Daily totals for each day in a range that had at least one drink logged. */
export function dailyDrinks(entries: Entry[], from: string, to: string) {
  const byDay = new Map<string, Entry[]>();
  for (const e of entries) {
    if (e.type !== "drink" && !(e.type === "bladder" && e.values.kind === "drink")) continue;
    byDay.set(e.day, [...(byDay.get(e.day) ?? []), e]);
  }
  const days: { day: string; label: string; total?: number; water?: number; caffeinated?: number }[] = [];
  for (let d = from; d <= to; d = shiftDay(d, 1)) {
    const list = byDay.get(d);
    const t = list ? drinkTotals(list) : null;
    days.push({
      day: d,
      label: new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      total: t?.total,
      water: t?.water,
      caffeinated: t?.caffeinated,
    });
  }
  const logged = days.filter((d) => d.total !== undefined);
  const avg = (k: "total" | "water" | "caffeinated") =>
    logged.length ? Math.round((logged.reduce((a, d) => a + (d[k] ?? 0), 0) / logged.length) * 10) / 10 : undefined;
  return { days, loggedDays: logged.length, avgTotal: avg("total"), avgWater: avg("water"), avgCaffeinated: avg("caffeinated") };
}
