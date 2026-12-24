import type { Entry } from "@/lib/db";
import { shiftDay } from "@/lib/format";
import { avg, num, round1 } from "./stats";

export function periodSummary(entries: Entry[]) {
  const bleeding = new Set(
    entries.filter((e) => e.type === "period" && ["light", "medium", "heavy", "flooding"].includes(String(e.values.flow))).map((e) => e.day),
  );
  const sorted = [...bleeding].sort();
  const starts = sorted.filter((d) => ![1, 2, 3].some((k) => bleeding.has(shiftDay(d, -k))));
  const lengths: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    lengths.push(Math.round((new Date(starts[i]).getTime() - new Date(starts[i - 1]).getTime()) / 86400000));
  }
  const heavyDays = entries.filter((e) => e.type === "period" && ["heavy", "flooding"].includes(String(e.values.flow))).length;
  const largeClots = entries.filter((e) => e.type === "period" && e.values.clots === "large").length;
  const pains = entries.filter((e) => e.type === "period").map((e) => num(e.values.pain)).filter((x): x is number => x !== undefined);
  return { starts, cycleLengths: lengths, bleedingDays: bleeding.size, heavyDays, largeClots, maxPain: pains.length ? Math.max(...pains) : undefined, avgPain: round1(avg(pains)) };
}
