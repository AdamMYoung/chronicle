/**
 * Medicines taken. The medicines diary has one entry each; a headache entry has
 * its painkillers as text ("Paracetamol 2 × 500mg, Sumatriptan"). Both are used.
 * On a day when the medicines diary has the same one, the headache's is taken
 * to be that dose, not another.
 */
import type { Entry } from "@/lib/db";
import { TRACKER_MAP, fieldOptionLabel, type TrackerId } from "@/lib/trackers";

/** A dose at the end of a name: "500mg", "2 × 500mg", "30/500". Not the 12 in "Vitamin B12" or the 3 in "Omega 3". */
const DOSE = /\s+(\d[\d.,]*\s*(?:[x×/]\s*\d|mg\b|mcg\b|µg\b|ug\b|g\b|ml\b|iu\b|units?\b|tablets?\b|capsules?\b|puffs?\b).*)$/i;

export function splitDose(text: string): { name: string; dose?: string } {
  const m = DOSE.exec(text);
  return m ? { name: text.slice(0, m.index).trim(), dose: m[1].trim() } : { name: text.trim() };
}
const keyOf = (name: string) => splitDose(name).name.toLowerCase();
const words = (v: unknown) => (typeof v === "string" ? v.trim() : "");

const optionLabel = (type: TrackerId, field: string, value: string) => fieldOptionLabel(TRACKER_MAP[type].fields.find((f) => f.id === field)!, value);

export function medicationSummary(entries: Entry[]) {
  const map = new Map<string, { name: string; dose?: string; first: string; last: string; times: number; effects: string[]; side: string[] }>();
  const oldestFirst = [...entries].sort((a, b) => a.at.localeCompare(b.at));
  const inDiary = new Set(oldestFirst.filter((e) => e.type === "medication").map((e) => `${e.day} ${keyOf(words(e.values.name))}`));
  const add = (day: string, name: string, dose: string, effect?: string, side?: string) => {
    const k = keyOf(name);
    const cur = map.get(k) ?? { name, first: day, last: day, times: 0, effects: [], side: [] };
    cur.dose = dose || cur.dose;
    cur.last = day;
    cur.times++;
    if (effect) cur.effects.push(effect);
    if (side) cur.side.push(side);
    map.set(k, cur);
  };
  for (const e of oldestFirst) {
    const v = e.values;
    if (e.type === "medication" && words(v.name)) {
      add(e.day, words(v.name), words(v.dose), typeof v.effect === "string" ? optionLabel("medication", "effect", v.effect) : undefined, words(v.sideEffects));
    }
    if (e.type === "headache") {
      const effect = typeof v.relief === "string" ? optionLabel("headache", "relief", v.relief) : undefined;
      for (const { name, dose } of words(v.medName).split(/,\s+|;|\n/).map(splitDose)) {
        if (name && !inDiary.has(`${e.day} ${name.toLowerCase()}`)) add(e.day, name, dose ?? "", effect);
      }
    }
  }
  return [...map.values()];
}
