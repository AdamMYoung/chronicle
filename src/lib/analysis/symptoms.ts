/**
 * Which symptoms each entry records. People note the same symptom in several
 * places: nausea in the symptom diary, after a meal, with a headache or while
 * standing. Everything that counts symptoms goes through symptomsIn(), so it
 * counts once a day wherever it was logged.
 *
 * Only things someone said they had are used. Nothing is worked out from a
 * measurement (a type 7 stool isn't turned into "Diarrhoea").
 */
import type { Entry } from "@/lib/db";
import { canonicalSymptom, findSymptom, isHeadache, isPain, symptomLabel } from "@/lib/symptoms";
import type { TrackerId } from "@/lib/trackers";
import { arr, avg, num, round1 } from "./stats";

export interface SymptomMention {
  id: string;
  /** 0-10, only when the score was given for this symptom. */
  severity?: number;
}

/** Tick-box options that are symptoms, by diary and field. Ones not listed (such as "Fine") aren't. */
const TICKED: Partial<Record<TrackerId, Record<string, Record<string, string>>>> = {
  food: {
    after: { bloating: "bloating", pain: "abdominal-pain", nausea: "nausea", reflux: "reflux", urgency: "bowel-urgency", tired: "fatigue" },
  },
  headache: {
    with: {
      aura: "custom:Aura",
      nausea: "nausea",
      vomiting: "vomiting",
      light: "light-sensitivity",
      sound: "sound-sensitivity",
      smell: "custom:Sensitive to smells",
      "eye-watering": "custom:Red or watery eye",
      dizzy: "dizziness",
    },
  },
  pain: { character: { tingling: "numbness-tingling" } },
  period: {
    symptoms: {
      cramps: "cramping",
      "back-pain": "back-pain",
      "pain-sex": "pain-during-sex",
      "pain-poo": "painful-bowel-movements",
      "pain-pee": "bladder-pain",
      bloating: "bloating",
      fatigue: "fatigue",
      mood: "pms-mood",
      headache: "headache",
      breast: "custom:Breast tenderness",
      dizzy: "dizziness",
    },
  },
  standing: {
    symptoms: { dizzy: "dizziness", palpitations: "palpitations", vision: "vision-problems", shaky: "custom:Shaky", nausea: "nausea", colour: "custom:Legs or feet turned purple" },
  },
};

/** Body map areas that match a listed symptom. The rest (knees, shoulders) stay on the body map. */
const PAIN_AT: Record<string, string> = {
  head: "headache",
  "head-back": "headache",
  chest: "chest-pain",
  "tummy-upper": "abdominal-pain",
  "tummy-lower": "abdominal-pain",
  pelvis: "pelvic-pain",
  "upper-back": "back-pain",
  "lower-back": "back-pain",
  "all-over": "widespread-pain",
  joints: "joint-pain",
};

/**
 * Brain fog and anxiety are sliders someone may fill in every day, however
 * mild. Below this they don't count, or "1 out of 10" would top the list.
 */
export const SLIDER_COUNTS_FROM = 4;

/** Every symptom recorded in one entry, each once. */
export function symptomsIn(e: Entry): SymptomMention[] {
  const v = e.values;
  const found = new Map<string, number | undefined>();
  const add = (id: string, severity?: number) => {
    const key = canonicalSymptom(id);
    const had = found.get(key);
    found.set(key, had === undefined ? severity : Math.max(had, severity ?? had));
  };
  const scored = (id: string, value: unknown, from = 1) => {
    const n = num(value);
    if (n !== undefined && n >= from) add(id, n);
  };

  for (const [field, options] of Object.entries(TICKED[e.type] ?? {})) {
    for (const x of arr(v[field])) {
      if (Object.hasOwn(options, x)) add(options[x]);
      else if (x.startsWith("custom:")) add(x);
    }
  }

  switch (e.type) {
    case "symptom":
      for (const s of arr(v.symptoms)) add(s, num(v.severity));
      break;
    case "headache":
      add("headache", num(v.severity));
      break;
    case "pain":
      if (v.severity === 0) break;
      for (const place of arr(v.location)) if (Object.hasOwn(PAIN_AT, place)) add(PAIN_AT[place], num(v.severity));
      if (arr(v.character).includes("cramping")) add("cramping", num(v.severity));
      break;
    case "period":
      scored("period-pain", v.pain);
      break;
    case "bowel":
      if (typeof v.blood === "string" && v.blood && v.blood !== "none") add("blood-in-poo");
      if (v.mucus === true) add("mucus-in-poo");
      if (v.urgency === "urgent" || v.urgency === "accident") add("bowel-urgency");
      scored("painful-bowel-movements", v.pain);
      break;
    case "bladder":
      if (v.kind === "leak") add("leaking");
      if (v.kind !== "drink" && v.urgency === "4") add("bladder-urgency");
      if (v.kind === "wee" && v.pain === true) add("bladder-pain");
      break;
    case "energy":
      scored("brain-fog", v.brainFog, SLIDER_COUNTS_FROM);
      if (v.crash === "moderate" || v.crash === "severe") add("post-exertional-malaise");
      break;
    case "sleep":
      if (v.refreshed === "no") add("unrefreshing-sleep");
      break;
    case "mood":
      scored("anxiety", v.anxiety, SLIDER_COUNTS_FROM);
      break;
    case "medication":
      // Free text, so only a side effect written exactly like a listed symptom. "No nausea" isn't one.
      for (const part of typeof v.sideEffects === "string" ? v.sideEffects.split(/[,;.&\n]|\band\b/) : []) {
        const id = findSymptom(part);
        if (id) add(id);
      }
      break;
  }
  return [...found].map(([id, severity]) => ({ id, severity }));
}

/** The days a symptom was recorded on, in any diary. */
export function symptomDays(entries: Entry[], test: (id: string) => boolean): Set<string> {
  return new Set(entries.filter((e) => symptomsIn(e).some((s) => test(s.id))).map((e) => e.day));
}

/** Days with a headache or migraine, wherever it was written down. */
export const headacheDays = (entries: Entry[]) => symptomDays(entries, isHeadache);
/** Days with a moderate or severe crash after activity. */
export const crashDays = (entries: Entry[]) => symptomDays(entries, (id) => id === "post-exertional-malaise");

const worst = (xs: (number | undefined)[]) => xs.reduce<number | undefined>((a, b) => (b === undefined ? a : Math.max(a ?? b, b)), undefined);

/** How bad the headache or migraine in an entry was, if it says. */
export const headacheScore = (e: Entry) => worst(symptomsIn(e).filter((s) => isHeadache(s.id)).map((s) => s.severity));

/** How bad the pain in an entry was: the pain diary, or a painful symptom logged anywhere else. */
export function painScore(e: Entry): number | undefined {
  if (e.type === "pain") return num(e.values.severity);
  return worst(symptomsIn(e).filter((s) => isPain(s.id)).map((s) => s.severity));
}

/** The worst score of any symptom or pain in an entry. */
export const worstScore = (e: Entry) => worst([painScore(e), ...symptomsIn(e).map((s) => s.severity)]);

export interface SymptomStat {
  id: string;
  label: string;
  days: number;
  count: number;
  avg?: number;
  max?: number;
}

export function symptomStats(entries: Entry[]): SymptomStat[] {
  const map = new Map<string, { days: Set<string>; count: number; sev: number[] }>();
  for (const e of entries) {
    for (const { id, severity } of symptomsIn(e)) {
      const cur = map.get(id) ?? { days: new Set(), count: 0, sev: [] };
      cur.days.add(e.day);
      cur.count++;
      if (severity !== undefined) cur.sev.push(severity);
      map.set(id, cur);
    }
  }
  return [...map.entries()]
    .map(([id, v]) => ({ id, label: symptomLabel(id), days: v.days.size, count: v.count, avg: round1(avg(v.sev)), max: v.sev.length ? Math.max(...v.sev) : undefined }))
    .sort((a, b) => b.days - a.days || (b.avg ?? 0) - (a.avg ?? 0));
}
