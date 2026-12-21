/**
 * Voice logging, the plain way: turn what someone said (or typed) into draft
 * diary entries using keyword lists, regular expressions and number and time
 * parsing. No language model and no network: everything runs on the device.
 *
 * `parseUtterance` returns drafts, ready to pre-fill the normal forms. A
 * draft can be missing something the form needs; `questionsFor` says what to
 * ask, and `answerQuestion` fills it in from the next thing said.
 */
import type { FieldValue } from "../db";
import { TRACKER_MAP, type Field, type TrackerId } from "../trackers";
import {
  BODY_PARTS, DRINK_CONTAINERS, DRINK_TYPES, DRINK_VERBS, DRUGS, EAT_VERBS, FOOD_CONTAINS, HEAD_PARTS, POSITIVE_WORDS, SEVERITY_WORDS, SYMPTOM_TERMS, TOOK_VERBS, VOLUME_UNITS,
} from "./lexicon";
import { drinkTag, hasVerb, negatedBefore, parsed, verbs } from "./nlp";
import { ALL_DAY, durationsMin, findScore, normalise, scoreAfter, wordScore } from "./numbers";
import { fuzzyHits, type FuzzyHit } from "./fuzzy";
import { findTime, findTimes, type TimeHit } from "./times";

export interface Draft {
  id: string;
  tracker: TrackerId;
  values: Record<string, FieldValue>;
  /** ISO time, when one was said. Otherwise the form uses "now". */
  at?: string;
  allDay?: boolean;
  /** The words this came from. */
  source: string;
  /**
   * Things the parser half-knows: a body part whose side is still unknown (`region`), or a guess from the
   * fuzzy pass that waits for a yes (`suggestField`, `suggestValue`, `suggestLabel`; `rejected` once refused).
   */
  hint?: Record<string, string>;
}

export interface Question {
  field: string;
  ask: string;
  /** A guess the walker can confirm with one tap ("naproxen"): the fuzzy pass made it, nothing is filled in yet. */
  suggest?: string;
}

type Part = Omit<Draft, "id" | "source">;
type Ctx = { now: Date; time: TimeHit | null; allDay?: boolean; eatVerb?: boolean };


/* ---------- Drinks ---------- */

/** quantity, size, container, "of", drink. */
const DRINK_PATTERN = "(#Value|a|an|another|some)? (small|large|big|tall|huge)? #DrinkContainer? of? #Drink+";
const SIZE = /^(?:small|large|big|tall|huge)$/;

/** "had", "drinking", "finished", "got through", or the word "cuppa" itself. */
const drinkVerb = (t: string) => hasVerb(t, DRINK_VERBS) || /\bcuppa\b|\bgot through\b|\bdowned\b/.test(t);

function drinks(t: string, ctx: Ctx): Part[] {
  const out: Part[] = [];
  const allDayWords = ALL_DAY.test(t) || !!ctx.allDay;
  const doc = parsed(t);
  doc.match(DRINK_PATTERN).forEach((m) => {
    if (negatedBefore(doc, m)) return;
    const terms = m.docs[0];
    const drinkTags = new Set(terms.filter((term) => term.tags?.has("Drink")).flatMap((term) => [...term.tags!]));
    const kind = DRINK_TYPES.find((d) => drinkTags.has(drinkTag(d.type)));
    if (!kind) return;
    const qtyText = terms[0].tags?.has("Drink") || terms[0].tags?.has("DrinkContainer") || SIZE.test(terms[0].normal) ? undefined : terms[0].normal;
    const container = terms.find((term) => term.tags?.has("DrinkContainer"))?.normal;
    if (!qtyText && !container && !drinkVerb(t) && (t.split(" ").length > 6 || t.split(" ").length < 2)) return;
    if (kind.needsQty && !qtyText && !container) return;
    if (kind.type === "tea" && /\b(?:for|at) tea\b|\btea ?time\b/.test(t) && !qtyText) return;
    const qty = qtyText && /^\d/.test(qtyText) ? Number(qtyText) : 1;
    let count = qty;
    let ml: number;
    if (container && container in VOLUME_UNITS) {
      ml = qty * VOLUME_UNITS[container];
      count = 1;
    } else {
      const unit = container
        ? kind.type === "alcohol" && /^glass/.test(container) ? 175 : DRINK_CONTAINERS[container] ?? kind.ml
        : kind.ml;
      ml = Math.round(qty * unit);
    }
    const values: Record<string, FieldValue> = { type: kind.type, amount: ml };
    if (count > 1) values.count = count;
    const day = allDayWords || (/\btoday\b/.test(t) && (count >= 3 || ml >= 1000));
    out.push({ tracker: "drink", values, ...(day ? { allDay: true } : timeOf(ctx)) });
  });
  return out;
}

function timeOf(ctx: Ctx): { at?: string } {
  return ctx.time ? { at: ctx.time.at.toISOString() } : {};
}

/* ---------- Sleep and naps ---------- */

const NAP_RE = /\b(?:nap(?:s|ped|ping)?|dozed|dozing|siesta|snoozed?|power nap)\b/;
const SLEEP_RE = /\b(?:slept|sleep|sleeping|asleep|insomnia|up all night)\b|\b(?:went|got|going) to (?:bed|sleep)\b|\bhours of sleep\b/;

function naps(t: string, ctx: Ctx): Part[] {
  if (!NAP_RE.test(t)) return [];
  const mins = durationsMin(t);
  if (!mins.length) {
    const bare = t.match(/\bfor (\d{1,3})\b(?!\s*(?:times|days))/);
    if (bare && Number(bare[1]) <= 240) mins.push(Number(bare[1]));
  }
  const countWord = t.match(/(\d+)\s*(?:naps?|times)\b|\bnap(?:s|ped)?\s+(\d+)\s+times\b/);
  let count = countWord ? Number(countWord[1] ?? countWord[2]) : 1;
  count = Math.min(Math.max(count, mins.length > count ? mins.length : 1), 6);
  return Array.from({ length: count }, (_, i) => {
    const m = mins.length === 0 ? undefined : mins.length === 1 ? mins[0] : mins[i];
    return { tracker: "nap" as const, values: m ? { minutes: m } : {}, ...timeOf(ctx) };
  });
}

function toHHMM(h: number, min: number) {
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

function sleep(t: string): Part[] {
  if (!SLEEP_RE.test(t) && !/\bwoke up (?:\d+ times|refreshed|unrefreshed|tired|exhausted|feeling (?:tired|exhausted))\b/.test(t)) return [];
  if (NAP_RE.test(t) && !/\bslept\b/.test(t)) return [];
  const values: Record<string, FieldValue> = {};
  const mins = durationsMin(t);
  const afternoon = /\b(?:afternoon|lunch)\b/.test(t);
  if (mins.length) {
    // A short daytime sleep is a nap, not a night.
    if (mins[0] < 120 && (afternoon || !/\bhours?\b/.test(t)) && /\bslept\b/.test(t) && !/\bnight\b/.test(t)) {
      return [{ tracker: "nap", values: { minutes: mins[0] } }];
    }
    values.hours = Math.round((mins[0] / 60) * 10) / 10;
  } else {
    const bare = t.match(/\b(?:slept|sleep(?:ing)?)\s+(?:for\s+)?(?:about\s+|around\s+|roughly\s+)?(\d+(?:\.\d+)?)\b(?!\s*(?:am|pm|:|times|oclock))/);
    if (bare && Number(bare[1]) <= 24) values.hours = Number(bare[1]);
  }
  // Times: "from 11pm to 6am", "went to bed at 11 and got up at 7".
  const range = t.match(/\bfrom (\d{1,2})(?::(\d{2}))?\s*(am|pm)? to (\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/);
  const bed = t.match(/\b(?:went to bed|going to bed|got into bed|bed) at (\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  const up = t.match(/\b(?:got up|woke up|woke|up) at (\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  const h24 = (h: string, ap: string | undefined, night: boolean) => {
    let n = Number(h) % 12;
    if (ap === "pm" || (!ap && night && Number(h) >= 6 && Number(h) !== 12) || (!ap && night && Number(h) === 12)) n += 12;
    return n;
  };
  let bedMin: number | undefined;
  let wakeMin: number | undefined;
  if (range) {
    bedMin = h24(range[1], range[3], true) * 60 + Number(range[2] ?? 0);
    wakeMin = h24(range[4], range[6], false) * 60 + Number(range[5] ?? 0);
  } else if (bed || up) {
    if (bed) bedMin = h24(bed[1], bed[3], true) * 60 + Number(bed[2] ?? 0);
    if (up) wakeMin = h24(up[1], up[3], false) * 60 + Number(up[2] ?? 0);
  }
  if (bedMin !== undefined) values.bedtime = toHHMM(Math.floor(bedMin / 60) % 24, bedMin % 60);
  if (wakeMin !== undefined) values.waketime = toHHMM(Math.floor(wakeMin / 60) % 24, wakeMin % 60);
  if (values.hours === undefined && bedMin !== undefined && wakeMin !== undefined) {
    values.hours = Math.round((((wakeMin - bedMin + 1440) % 1440) / 60) * 2) / 2;
  }
  const q = scoreAfter(t, /sleep quality|quality of (?:my )?sleep|sleep (?:was|rated)/) ?? scoreAfter(t, /sleep/) ;
  if (/\bsleep quality\b|\brate (?:my )?sleep\b/.test(t) && q !== undefined) values.quality = q;
  else if (/\b(?:slept|sleep (?:was|quality was))\s+(?:really |very |so )?(?:terribl[ey]|awful(?:ly)?|dreadful(?:ly)?)\b|\bsleep was (?:terrible|awful)\b|\b(?:terrible|awful|dreadful) night\b/.test(t)) values.quality = 2;
  else if (/\b(?:slept|sleep was) (?:really |very |so )?(?:bad(?:ly)?|poor(?:ly)?|restless(?:ly)?|terribl[ey])\b|\b(?:really |very )restless\b|\bsleep was (?:bad|poor|rubbish)\b|\brestless night\b|\bbad night\b/.test(t)) values.quality = 3;
  else if (/\b(?:slept|sleep was) (?:really |very |so )?(?:great|brilliantly|like a log|soundly|wonderfully)\b|\bgreat (?:night|sleep)\b/.test(t)) values.quality = 9;
  else if (/\b(?:slept|sleep was) (?:really |very |so )?(?:well|good|fine)\b|\bgood (?:night|sleep)\b/.test(t)) values.quality = 7;
  if (/\b(?:unrefreshed|not refreshed|wasn't refreshed|didn't feel rested|not rested|woke up (?:tired|exhausted|unrefreshed)|woke up feeling (?:tired|exhausted))\b/.test(t)) values.refreshed = "no";
  else if (/\brefreshed\b|\bwoke up feeling (?:great|good|rested)\b/.test(t)) values.refreshed = "yes";
  const wk = t.match(/\bwoke(?: up)? (\d+) times\b|\bwoken (?:up )?(\d+) times\b|\bwaking (?:up )?(\d+) times\b/);
  if (wk) values.wakings = Number(wk[1] ?? wk[2] ?? wk[3]);
  return [{ tracker: "sleep", values }];
}

/* ---------- Pain, headache, regions ---------- */

/** One stray number in a phrase about how bad something is ("knee pain left side 5") is the score. */
function loneNumber(t: string): number | undefined {
  const all = [...t.matchAll(/\b(\d{1,2})\b(?!\s*(?:hours?|hrs?|h\b|mins?|minutes?|am\b|pm\b|times?|mg|mcg|ml|l\b|litres?|:|%|days?|weeks?))/g)].map((m) => Number(m[1]));
  return all.length === 1 && all[0] <= 10 ? all[0] : undefined;
}

function severity(t: string, anchor?: RegExp): number | undefined {
  return (anchor ? scoreAfter(t, anchor) : undefined) ?? findScore(t) ?? loneNumber(t) ?? wordScore(t, SEVERITY_WORDS);
}

function sideWords(t: string): { l: boolean; r: boolean } {
  const both = /\bboth\b/.test(t);
  return { l: both || /\bleft\b/.test(t), r: both || /\bright\b/.test(t) };
}

function bodyRegions(t: string, base?: string): { ids: string[]; needSide?: string } {
  const ids: string[] = [];
  let needSide: string | undefined;
  const side = sideWords(t);
  const parts = base ? BODY_PARTS.filter((p) => p.id === base) : BODY_PARTS;
  const taken: string[] = [];
  for (const p of parts) {
    const m = t.match(p.re);
    if (!m) continue;
    // "lower back" already claimed the word "back".
    if (taken.some((x) => x.includes(m[0]))) continue;
    taken.push(m[0]);
    if (!p.sided) {
      ids.push(p.id);
      continue;
    }
    const plural = p.plural?.test(t);
    const l = side.l || !!plural;
    const r = side.r || !!plural;
    if (l) ids.push(`${p.id}-l`);
    if (r) ids.push(`${p.id}-r`);
    if (!l && !r) needSide = p.id;
  }
  return { ids: [...new Set(ids)], needSide };
}

function headRegions(t: string, base?: string): { ids: string[]; needSide?: string } {
  const ids: string[] = [];
  let needSide: string | undefined;
  const side = sideWords(t);
  const parts = base ? HEAD_PARTS.filter((p) => p.id === base) : HEAD_PARTS;
  for (const p of parts) {
    if (!p.re.test(t)) continue;
    if (!p.sided) {
      ids.push(p.id);
      continue;
    }
    const both = !side.l && !side.r && (p.id === "eye" || p.id === "back-head" || p.id === "neck" || p.id === "skull-base");
    if (side.l || both) ids.push(`${p.id}-l`);
    if (side.r || both) ids.push(`${p.id}-r`);
    if (!side.l && !side.r && !both) needSide = p.id;
  }
  if (!ids.length && !needSide && !base && (side.l || side.r)) {
    // "on the left side" with no part named: the temple is the nearest tappable spot.
    if (side.l) ids.push("temple-l");
    if (side.r) ids.push("temple-r");
  }
  return { ids: [...new Set(ids)], needSide };
}

const HEADACHE_RE = /\bheadaches?\b|\bmigraines?\b|\bhead (?:is |was )?(?:pounding|throbbing|hurts|hurting|splitting|aching)\b/;
const PAIN_STRONG = /\b(?:pain|painful|hurts|hurting|hurt|cramps?|cramping|aching)\b/;
const PAIN_WEAK = /\b(?:ache|aches|sore|soreness|stiff|stabbing|throbbing)\b/;
const CHARACTER: [RegExp, string][] = [
  [/\bburning\b/, "burning"],
  [/\bstabbing\b|\bsharp\b/, "stabbing"],
  [/\bshooting\b/, "shooting"],
  [/\bthrobbing\b|\bpulsing\b|\bpounding\b/, "throbbing"],
  [/\bcramp(?:s|ing)?\b/, "cramping"],
  [/\btingling\b/, "tingling"],
  [/\bstiff(?:ness)?\b/, "stiffness"],
  [/\baching\b|\bache\b|\bdull\b/, "aching"],
];

function pain(t: string, ctx: Ctx): Part[] {
  if (HEADACHE_RE.test(t) || /\bperiod\b|\bmenstrual\b|\b(?:light|medium|heavy|normal) flow\b/.test(t) || /\bchest pain\b/.test(t)) return [];
  const strong = PAIN_STRONG.test(t);
  if (!strong && !PAIN_WEAK.test(t)) return [];
  if (/\bjoint pain\b|\bmuscle pain\b/.test(t)) return [];
  const { ids, needSide } = bodyRegions(t);
  if (!strong && !ids.length && !needSide) return [];
  const values: Record<string, FieldValue> = {};
  if (ids.length) values.location = ids;
  const sev = severity(t, /pain|hurts|hurting|ache|aching|sore/);
  if (sev !== undefined) values.severity = sev;
  const chars = CHARACTER.filter(([re]) => re.test(t)).map(([, v]) => v);
  if (chars.length) values.character = [...new Set(chars)];
  if (/\bswollen\b|\bswelling\b/.test(t)) values.swelling = true;
  return [{ tracker: "pain", values, ...(needSide && !ids.length ? { hint: { region: needSide } } : {}), ...timeOf(ctx) }];
}

function headache(t: string, ctx: Ctx): Part[] {
  if (!HEADACHE_RE.test(t)) return [];
  const values: Record<string, FieldValue> = {};
  const sev = severity(t, /headache|migraine|head/);
  if (sev !== undefined) values.severity = sev;
  const { ids, needSide } = headRegions(t);
  if (ids.length) values.location = ids;
  const mins = durationsMin(t);
  if (mins.length && /\b(?:for|lasted|lasting)\b/.test(t)) values.durationHours = Math.round((mins[0] / 60) * 2) / 2;
  const classes = new Set<string>();
  for (const d of DRUGS) if (d.headacheClass && new RegExp(`\\b(?:${d.re})\\b`).test(t)) classes.add(d.headacheClass);
  if (/\bpainkillers?\b/.test(t)) classes.add("simple");
  if (classes.size) values.medClass = [...classes];
  const feel: string[] = [];
  return [{ tracker: "headache", values: feel.length ? { ...values, feel } : values, ...(needSide && !ids.length ? { hint: { region: needSide } } : {}), ...timeOf(ctx) }];
}

/* ---------- Medicines ---------- */

/** "took", "taken", "popped", "had": any form of these verbs counts (compromise matches on the root). */
const TOOK = verbs(TOOK_VERBS);
const NOT_MEDS = /^(?:a nap|a shower|a bath|a break|a walk|a rest|my time|some time|a look|a day|the day|care|it easy|off|a moment|the bus|the train|a while|a minute|a seat|part|photos?|notes?|the dog)\b/;
/** A verb, then fillers ("my", "two"), at most one more word, then the medicine. */
const TOOK_DRUG = `${TOOK} (my|some|a|an|the|another|extra|more|#Value)* .? #Drug+`;

function medicines(t: string, ctx: Ctx): Part[] {
  const out: Part[] = [];
  const seen = new Set<string>();
  const dose = t.match(/(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml|units?)\b/);
  const mk = (name: string, kind?: string): Part => {
    const values: Record<string, FieldValue> = {};
    if (name) values.name = name;
    if (dose) values.dose = `${dose[1]}${dose[2]}`;
    if (kind) values.kind = kind;
    return { tracker: "medication", values, ...timeOf(ctx) };
  };
  const doc = parsed(t);
  doc.match(TOOK_DRUG).forEach((m) => {
    if (negatedBefore(doc, m)) return;
    // Each run of terms with the same medicine tag is one medicine ("iron tablets, vitamin d" is two).
    const all = doc.docs.flat();
    const runs: (typeof all)[] = [];
    for (const x of (m.docs[0] ?? []).filter((x) => x.tags?.has("Drug"))) {
      const tag = [...x.tags!].find((g) => /^Drug\d+$/.test(g));
      const run = runs.at(-1);
      if (run && [...run[0].tags!].includes(tag!) && !run.at(-1)!.post?.trim()) run.push(x);
      else runs.push([x]);
    }
    for (const run of runs) {
      const entry = DRUGS[Number([...run[0].tags!].find((g) => /^Drug\d+$/.test(g))!.slice(4))];
      let surface = run.map((x) => x.normal).join(" ");
      // "omega 3": the number is part of the name, though the tagger leaves it a number.
      const next = all[all.findIndex((x) => x.id === run.at(-1)!.id) + 1]?.normal;
      if (next && entry.words.includes(`${surface} ${next}`)) surface += ` ${next}`;
      const name = entry.name || surface.replace(/\b\w/g, (c) => c.toUpperCase());
      if (seen.has(name)) continue;
      seen.add(name);
      out.push(mk(name, entry.kind));
    }
  });
  if (!out.length) {
    doc.match(`${TOOK} (my|some|the) (meds|medication|medicine|tablets|pills)`).forEach((m) => {
      if (!out.length && !negatedBefore(doc, m)) out.push(mk(""));
    });
    const named = t.match(/\b(?:took|taken|popped)\s+my\s+([a-z][a-z-]{3,})\b/);
    if (!out.length && named && !NOT_MEDS.test(`${named[1]}`) && !/^(?:meds|medication|medicine|tablets|pills|time|day|nap)$/.test(named[1])) out.push(mk(named[1].replace(/^\w/, (c) => c.toUpperCase())));
  }
  return out;
}

/* ---------- Energy, mood, recap ---------- */

function energy(t0: string, ctx: Ctx): Part[] {
  const t = t0.replace(/\bwoke up (?:feeling )?(?:tired|exhausted|unrefreshed)\b/g, "").replace(/\benergy drinks?\b/g, "");
  const trigger = /\benergy\b|\b(?:tired|exhausted|fatigued?|drained|wiped out|wiped|shattered|sluggish|knackered|worn out|zonked)\b|\bcrash(?:ed)?\b/.test(t);
  if (!trigger) return [];
  // Tiredness mentioned in passing next to another diary's own words is that diary's business.
  if (/\bfeel(?:ing)? sick\b/.test(t) && !/\benergy\b/.test(t)) return [];
  const values: Record<string, FieldValue> = {};
  const hasWord = /\benergy\b|\b(?:tired|exhausted|fatigued?|drained|wiped out|wiped|shattered|sluggish|knackered|worn out|zonked)\b/.test(t);
  if (hasWord) {
    const s = scoreAfter(t, /energy|energy levels?/) ?? findScore(t) ?? wordScore(t, POSITIVE_WORDS);
    if (s !== undefined) values.energy = s;
  }
  if (/\bcrash(?:ed)?\b/.test(t)) values.crash = /\bsevere|bad|terrible\b/.test(t) ? "severe" : /\bmild|small|slight\b/.test(t) ? "mild" : "moderate";
  if (/\b(?:in bed all day|bedbound|bed bound|stayed in bed)\b/.test(t)) values.activity = "bed";
  else if (/\b(?:resting all day|rested all day|lay down all day|took it easy)\b/.test(t)) values.activity = "rest";
  else if (/\b(?:busy day|pushed through|overdid it)\b/.test(t)) values.activity = "busy";
  return [{ tracker: "energy", values, ...timeOf(ctx) }];
}

const MOOD_TRIGGER = /\bmood\b|\b(?:feeling|felt|feel|been)\s+(?:really |very |a bit |so )?(?:low|down|sad|depressed|happy|cheerful|great|good|anxious|stressed|irritable|miserable|tearful|upbeat|calm)\b|\b(?:stressed|stress|anxious|anxiety|depressed|tearful|miserable|panicky)\b/;

function mood(t: string, ctx: Ctx): Part[] {
  if (!MOOD_TRIGGER.test(t)) return [];
  const values: Record<string, FieldValue> = {};
  const m = scoreAfter(t, /mood/);
  if (m !== undefined) values.mood = m;
  else if (/\bmood\b|\b(?:feeling|felt|feel|been)\b/.test(t) && !/\b(?:stressed|stress|anxious|anxiety)\b/.test(t)) {
    const s = findScore(t) ?? wordScore(t, POSITIVE_WORDS);
    if (s !== undefined) values.mood = s;
  } else if (/\b(?:depressed|miserable|tearful)\b/.test(t)) values.mood = 2;
  else if (/\b(?:low|down|sad)\b/.test(t) && !/\b(?:stress|anxi)/.test(t)) values.mood = 3;
  const lvl = (re: RegExp) => scoreAfter(t, re) ?? (/\b(?:really|very|extremely|so) (?:stressed|anxious)\b/.test(t) ? 8 : /\ba bit (?:stressed|anxious)\b/.test(t) ? 4 : 6);
  if (/\bstress(?:ed)?\b/.test(t)) values.stress = lvl(/stress(?:ed)?/);
  if (/\banxi(?:ous|ety)\b|\bpanicky\b/.test(t)) values.anxiety = lvl(/anxi(?:ous|ety)/);
  return [{ tracker: "mood", values, ...timeOf(ctx) }];
}

const DAY_WORDS: [RegExp, number][] = [
  [/\b(?:terrible|awful|dreadful|horrible)\s+(?:day|one)\b/, 2],
  [/\b(?:bad|rough|tough|hard|difficult|poor|rubbish)\s+(?:day|one)\b/, 3],
  [/\b(?:okay|ok|average|so-so|alright|fine|middling)\s+(?:day|one)\b/, 5],
  [/\b(?:good|decent|nice)\s+(?:day|one)\b/, 7],
  [/\b(?:great|brilliant|fantastic|best)\s+(?:day|one)\b/, 9],
];

function recap(t: string): Part[] {
  const trigger =
    /\b(?:end of day|end-of-day|daily|day) recap\b|\brecap\b|\b(?:rate|give|score|rating)\b.*\b(?:today|the day|my day)\b|\b(?:today|the day|my day)\s+(?:was|has been|felt|went)\b|\bday (?:was|rated)\b|\boverall\b.*\b(?:today|day)\b|\b(?:today|day)\b.*\boverall\b/.test(t);
  if (!trigger) return [];
  const values: Record<string, FieldValue> = {};
  const overall = scoreAfter(t, /overall|today(?: was)?|day(?: was)?|my day/) ?? findScore(t) ?? wordScore(t, DAY_WORDS);
  if (overall !== undefined) values.overall = overall;
  const recapOnly = /\brecap\b/.test(t);
  const field = (id: string, re: RegExp) => {
    const s = scoreAfter(t, re);
    if (s !== undefined && recapOnly) values[id] = s;
  };
  field("energy", /energy/);
  field("mood", /mood/);
  field("sleepQuality", /sleep/);
  field("pain", /pain/);
  return [{ tracker: "recap", values, allDay: true }];
}

/* ---------- Symptoms, food, bowel, bladder, period, appointments ---------- */

/** Every symptom named in the text, in the order of the lexicon. */
function symptomIds(t: string): string[] {
  const doc = parsed(t);
  return SYMPTOM_TERMS.filter((s) => doc.has(`(${s.say.join("|")})`)).map((s) => s.id);
}

function symptoms(t: string, ctx: Ctx): Part[] {
  const ids = symptomIds(t);
  if (!ids.length) return [];
  if (ids.includes("diarrhoea") && /\b(?:poo|stool|toilet|loo|bowel)\b/.test(t)) return [];
  if (ids.includes("constipation") && /\b(?:poo|stool|toilet|loo|bowel)\b/.test(t)) return [];
  const sev = findScore(t) ?? loneNumber(t) ?? wordScore(t, SEVERITY_WORDS);
  const values: Record<string, FieldValue> = { symptoms: ids };
  if (sev !== undefined) values.severity = sev;
  return [{ tracker: "symptom", values, ...timeOf(ctx) }];
}

const eatVerb = (t: string) => hasVerb(t, EAT_VERBS);
const MEALS: [RegExp, string][] = [
  [/\bbreakfast\b/, "breakfast"],
  [/\blunch(?:time)?\b/, "lunch"],
  [/\b(?:dinner|supper)\b/, "dinner"],
  [/\bsnack(?:ed)?\b/, "snack"],
];

function food(t: string, ctx: Ctx): Part[] {
  const doc = parsed(t);
  if ((!eatVerb(t) && (ctx.eatVerb || !/\bfor (?:breakfast|lunch(?:time)?|dinner|supper)\b/.test(t))) || !doc.has("#Food")) return [];
  const values: Record<string, FieldValue> = {};
  const meal = MEALS.find(([re]) => re.test(t));
  if (meal) values.meal = meal[1];
  // What was eaten is everything after the first eating verb ("snacked on" counts as one).
  const terms = doc.docs.flat();
  const verb = doc.match(verbs(EAT_VERBS)).docs[0]?.[0];
  const at = verb ? terms.findIndex((x) => x.id === verb.id) : -1;
  const after = at >= 0 ? terms.slice(at + 1) : [];
  const m = at >= 0 ? [t, (after[0]?.normal === "on" ? after.slice(1) : after).map((x) => `${x.pre}${x.text}${x.post}`).join("").trim()] : null;
  let items = (m?.[1] ?? t)
    .replace(/\b(?:for|as my|as a|at) (?:breakfast|lunch(?:time)?|dinner|supper|a snack|snack)\b/g, "")
    .replace(/\b(?:this morning|this afternoon|this evening|tonight|yesterday|today|at \d{1,2}(?::\d{2})?\s*(?:am|pm)?)\b/g, "")
    .replace(/\s+/g, " ")
    .replace(/^(?:a|an|some|my|the)\s+/, "")
    .replace(/[ ,]+$/, "")
    .trim();
  if (!items) items = "";
  if (items) values.items = items;
  const contains = [...new Set(FOOD_CONTAINS.filter(([re]) => re.test(t)).map(([, v]) => v))];
  if (contains.length) values.contains = contains;
  return [{ tracker: "food", values, ...timeOf(ctx) }];
}

function bristolFrom(t: string): number | undefined {
  const typed = t.match(/\btype\s*([1-7])\b/);
  if (typed) return Number(typed[1]);
  if (/\b(?:watery|liquid|diarrh?oea)\b/.test(t)) return 7;
  if (/\b(?:runny|mushy|loose|soft blobs)\b/.test(t)) return /\brunny\b/.test(t) ? 7 : 6;
  if (/\b(?:rabbit|pellets|hard lumps)\b/.test(t)) return 1;
  if (/\b(?:hard|lumpy|constipated)\b/.test(t)) return 2;
  if (/\b(?:normal|healthy|well-formed|perfect|smooth|sausage)\b/.test(t)) return 4;
  return undefined;
}

function bowel(t: string, ctx: Ctx): Part[] {
  if (!/\b(?:poo|poos|pooed|poop|pooped|stool|stools|bowel movement|bowels?|loo|number two)\b/.test(t) && !(/\b(?:diarrh?oea|constipated)\b/.test(t) && /\b(?:toilet|went)\b/.test(t))) return [];
  const values: Record<string, FieldValue> = {};
  const b = bristolFrom(t);
  if (b !== undefined) values.bristol = b;
  if (/\bblood(?:y)?\b/.test(t) && !/\bno blood\b|\bwithout blood\b/.test(t)) {
    values.blood = /\bmixed\b/.test(t) ? "mixed" : /\b(?:in the (?:toilet|bowl)|bowl)\b/.test(t) ? "bowl" : "paper";
  }
  if (/\b(?:urgent|urgently|rushed|had to run|emergency)\b/.test(t)) values.urgency = "urgent";
  if (/\baccident\b|\bdidn't make it\b/.test(t)) values.urgency = "accident";
  if (/\bmucus\b/.test(t)) values.mucus = true;
  if (/\bstrain(?:ed|ing)\b/.test(t)) values.straining = true;
  if (/\bdidn't feel (?:finished|empty)\b|\bincomplete\b/.test(t)) values.incomplete = true;
  return [{ tracker: "bowel", values, ...timeOf(ctx) }];
}

function bladder(t: string, ctx: Ctx): Part[] {
  if (!/\b(?:wee|weed|wees|pee|peed|peeing|urinat\w*|leak(?:ed|ing|s)?|wet myself)\b/.test(t)) return [];
  if (/\bneeding to pee\b|\bpee(?:ing)? (?:a lot|often|loads)\b/.test(t)) return [];
  const values: Record<string, FieldValue> = { kind: /\bleak|wet myself\b/.test(t) ? "leak" : "wee" };
  const ml = t.match(/(\d+)\s*ml\b/);
  if (ml) values.volume = Number(ml[1]);
  return [{ tracker: "bladder", values, ...timeOf(ctx) }];
}

function period(t: string, ctx: Ctx): Part[] {
  if (!/\bperiods?\b|\bbleeding\b|\bspotting\b|\bmenstrua\w+\b|\b(?:light|medium|heavy|normal) flow\b/.test(t)) return [];
  if (/\bheavy periods\b/.test(t) && !/\b(?:today|started|got)\b/.test(t)) return [];
  const values: Record<string, FieldValue> = {};
  if (/\bflooding\b/.test(t)) values.flow = "flooding";
  else if (/\bspotting\b/.test(t)) values.flow = "spotting";
  else if (/\bheavy\b/.test(t)) values.flow = "heavy";
  else if (/\blight\b/.test(t)) values.flow = "light";
  else if (/\b(?:medium|moderate|normal)\b/.test(t)) values.flow = "medium";
  else if (/\b(?:finished|ended|stopped|over)\b/.test(t)) values.flow = "none";
  const p = scoreAfter(t, /pain(?:ful)?|cramps?|cramping/) ?? (/\b(?:pain|painful|cramps?|cramping)\b/.test(t) ? findScore(t) : undefined);
  if (p !== undefined) values.pain = p;
  if (/\blarge clots\b|\bbig clots\b/.test(t)) values.clots = "large";
  else if (/\bclots\b/.test(t)) values.clots = "small";
  return [{ tracker: "period", values, ...timeOf(ctx) }];
}

const APPT_PLACE: [RegExp, string][] = [
  [/\ba&e\b|\burgent care\b|\b111\b|\bwalk-in\b/, "urgent"],
  [/\bblood tests?\b|\bscan\b|\bmri\b|\bx-?ray\b|\bultrasound\b|\bcolonoscopy\b|\bendoscopy\b/, "test"],
  [/\bnurse\b|\bpharmacist\b/, "nurse"],
  [/\bspecialist\b|\bconsultant\b|\bhospital\b|\bclinic\b|\bphysio(?:therapist)?\b|\bgastroenterolog\w+\b|\bneurolog\w+\b|\bgynaecolog\w+\b/, "specialist"],
  [/\bgp\b|\bdoctor\b|\bdr\b|\bsurgery\b/, "gp"],
];

function appointment(t: string, ctx: Ctx): Part[] {
  if (!/\b(?:saw|seeing|seen|visited|appointment|went to|been to|had (?:a|an|my)|attended|went for|got my)\b/.test(t)) return [];
  const kind = APPT_PLACE.find(([re]) => re.test(t));
  if (!kind) return [];
  if (/\b(?:have|got) an? appointment (?:on|next|tomorrow)\b|\btomorrow\b|\bnext week\b/.test(t)) return [];
  const values: Record<string, FieldValue> = { kind: kind[1] };
  const who = t.match(/\bdr\.? ([a-z]+)\b/);
  if (who) values.with = `Dr ${who[1].replace(/^\w/, (c) => c.toUpperCase())}`;
  return [{ tracker: "appointment", values, ...timeOf(ctx) }];
}

/* ---------- Words that sounded like something ---------- */

/** The values without these fields. */
const without = (values: Record<string, FieldValue>, ...fields: string[]) => Object.fromEntries(Object.entries(values).filter(([k]) => !fields.includes(k)));

const suggestion = (field: string, value: string, label: string) => ({ suggestField: field, suggestValue: value, suggestLabel: label });

/** The clause with what was heard put right: "took coco damol" becomes "took co codamol". */
const putRight = (g: string, hits: FuzzyHit[]) => hits.reduce((s, h) => s.replace(new RegExp(`\\b${h.spoken.split(" ").join("[^a-z]+")}\\b`), h.word), g);

/** The name an entry is logged under, for a drug word. */
const drugName = (h: FuzzyHit) => DRUGS[h.ref as number].name || h.word.replace(/\b\w/g, (c) => c.toUpperCase());

/**
 * Guesses worth making: not already said properly in the same clause, and the clause only makes sense
 * with the word put right ("took coco damol" does; "the nap rocks in the sun" does not).
 */
function guessesIn(g: string, ctx: Ctx): FuzzyHit[] {
  const hits = fuzzyHits(g);
  if (!hits.length) return [];
  const said = medicines(g, ctx).map((p) => p.values.name);
  return hits.filter((h) => {
    const fixed = putRight(g, [h]);
    if (h.kind === "drug") return !said.includes(drugName(h)) && medicines(fixed, ctx).some((p) => p.values.name === drugName(h));
    if (h.kind === "symptom") return symptoms(fixed, ctx).some((p) => (p.values.symptoms as string[]).includes(h.ref as string));
    return !HEADACHE_RE.test(g) && headache(fixed, ctx).length > 0;
  });
}

/**
 * Read a clause, allowing for words that sound like a medicine, symptom or headache ("coco damol",
 * "migrane"). The clause is read with the word put right, then whatever came from a guess is kept as a
 * draft with the guessed field left empty and a hint, so the follow-up question asks "Did you mean ...?".
 */
function readClause(g: string, ctx: Ctx): Part[] {
  const hits = guessesIn(g, ctx);
  if (!hits.length) return EXTRACTORS.flatMap((ex) => ex(g, ctx));
  let parts = EXTRACTORS.flatMap((ex) => ex(putRight(g, hits), ctx));
  // A guessed medicine must not quietly fill in a headache's painkiller: that comes only from what was said properly.
  if (hits.some((h) => h.kind === "drug")) {
    const said = headache(g, ctx)[0]?.values.medClass;
    parts = parts.map((p) => {
      if (p.tracker !== "headache") return p;
      const values = without(p.values, "medClass");
      return { ...p, values: said ? { ...values, medClass: said } : values };
    });
  }
  for (const h of hits) {
    if (h.kind === "drug") {
      const want = drugName(h);
      parts = parts.map((p) => {
        if (p.tracker !== "medication" || p.values.name !== want) return p;
        const values = without(p.values, "name", "kind");
        return { ...p, values, hint: suggestion("name", want, want.toLowerCase()) };
      });
    } else if (h.kind === "symptom") {
      parts = parts.map((p) => {
        const ids = p.values.symptoms as string[] | undefined;
        if (p.tracker !== "symptom" || p.hint?.suggestField || !ids?.includes(h.ref as string)) return p;
        const values = without(p.values, "symptoms");
        const rest = ids.filter((x) => x !== h.ref);
        return { ...p, values: rest.length ? { ...values, symptoms: rest } : values, hint: suggestion("symptoms", h.ref as string, h.word) };
      });
    } else {
      parts = parts.map((p) => (p.tracker === "headache" && !HEADACHE_RE.test(g) ? { ...p, hint: { ...p.hint, ...suggestion("confirm", h.word, h.word) } } : p));
    }
  }
  return parts;
}

/* ---------- Putting it together ---------- */

type Extractor = (t: string, ctx: Ctx) => Part[];
const EXTRACTORS: Extractor[] = [drinks, naps, sleep, pain, headache, medicines, energy, mood, recap, symptoms, food, bowel, bladder, period, appointment];

/** Diaries where one utterance means one entry: split-up phrases ("mood 6, stress 8") are merged. */
const MERGE: TrackerId[] = ["mood", "energy", "sleep", "recap", "period"];

/** Talk about someone else ("my sister has migraines") is not the speaker's own diary. */
const SOMEONE_ELSE = /\b(?:my (?:sister|brother|mum|mom|dad|mother|father|wife|husband|partner|friend|son|daughter|colleague|boss|dog|cat)|he|she|they)\b/;
const SPEAKER = /\b(?:i|i'm|i've|i'd|me|myself)\b/;

function clauses(text: string): string[] {
  return text
    .split(/\s*(?:[;!?,]|\.(?=\s|$)|\bbut\b|\bthen\b|\balso\b|\bplus\b|\band\b|\bwhile\b|\bso\b)\s*/)
    .map((c) => c.trim())
    .filter((c) => c && !(SOMEONE_ELSE.test(c) && !SPEAKER.test(c)));
}

let counter = 0;

export function parseUtterance(raw: string, now: Date = new Date()): Draft[] {
  const text = normalise(raw);
  if (!text) return [];
  // "End of day recap, energy 4, mood 7": the whole thing is one recap, not four diaries.
  if (/\brecap\b/.test(text)) return recap(text).map((p) => ({ ...p, id: `v${++counter}`, source: text }));
  const allDay = ALL_DAY.test(text);
  const eatVerb = hasVerb(text, EAT_VERBS);
  // A time said once applies to everything said; with two different ones it only applies to its own clause.
  const hits = findTimes(text, now);
  const globalTime = hits.length && new Set(hits.map((h) => h.at.getTime())).size === 1 ? hits[0] : null;

  const ctxFor = (clause: string): Ctx => ({ now, time: findTime(clause, now) ?? globalTime, allDay, eatVerb });
  const parts = clauses(text);
  // Phrases with nothing to log join the clause before them ("a headache, about a 7").
  const groups: string[] = [];
  let lead = "";
  for (const c of parts) {
    const topical = EXTRACTORS.some((ex) => ex(c, ctxFor(c)).length > 0) || guessesIn(c, ctxFor(c)).length > 0;
    if (topical) {
      groups.push(`${lead} ${c}`.trim());
      lead = "";
    } else if (groups.length) groups[groups.length - 1] += `, ${c}`;
    else lead += ` ${c}`;
  }
  const drafts: Draft[] = [];
  for (const g of groups) {
    const ctx = ctxFor(g);
    for (const p of readClause(g, ctx)) drafts.push({ ...p, id: `v${++counter}`, source: g });
  }
  return enrich(mergeSingles(drafts));
}

function mergeSingles(drafts: Draft[]): Draft[] {
  const out: Draft[] = [];
  for (const d of drafts) {
    const sameSymptoms = (o: Draft) => d.tracker === "symptom" && o.tracker === "symptom" && !!d.values.symptoms && !!o.values.symptoms && [...(o.values.symptoms as string[])].sort().join() === [...(d.values.symptoms as string[])].sort().join();
    const prior = MERGE.includes(d.tracker) ? out.find((o) => o.tracker === d.tracker) : out.find(sameSymptoms);
    if (prior) {
      prior.values = { ...prior.values, ...d.values };
      prior.source += `, ${d.source}`;
    } else out.push(d);
  }
  return out;
}

/** "Took ibuprofen" next to a headache fills in the headache's painkiller too. */
function enrich(drafts: Draft[]): Draft[] {
  // "Medium flow, a bit of cramping about a 3": cramps next to a period are the period's pain, not a body pain.
  const per = drafts.find((d) => d.tracker === "period");
  if (per) {
    const cramps = drafts.filter((d) => d.tracker === "pain" && !d.values.location && JSON.stringify(d.values.character) === '["cramping"]');
    for (const c of cramps) {
      if (per.values.pain === undefined && c.values.severity !== undefined) per.values.pain = c.values.severity;
      drafts = drafts.filter((d) => d !== c);
    }
  }
  // One meal named for the whole utterance ("toast and a coffee for breakfast") covers the food in it.
  const meals = new Set(drafts.flatMap((d) => MEALS.filter(([re]) => re.test(d.source)).map(([, m]) => m)));
  if (meals.size === 1) for (const d of drafts) if (d.tracker === "food" && !d.values.meal) d.values.meal = [...meals][0];
  const heads = drafts.filter((d) => d.tracker === "headache");
  if (heads.length !== 1) return drafts;
  const head = heads[0];
  if (head.values.medClass) return drafts;
  for (const med of drafts.filter((d) => d.tracker === "medication")) {
    const drug = DRUGS.find((d) => d.headacheClass && new RegExp(`\\b(?:${d.re})\\b`).test(med.source.toLowerCase()));
    if (drug?.headacheClass) {
      head.values.medClass = [drug.headacheClass];
      if (med.values.name) head.values.medName = String(med.values.name) + (med.values.dose ? ` ${med.values.dose}` : "");
    }
  }
  return drafts;
}

/* ---------- Follow-up questions ---------- */

const ASK: Record<string, string> = {
  "drink.type": "What did you drink?",
  "symptom.symptoms": "What are you experiencing?",
  "symptom.severity": "How bad is it, from 0 to 10?",
  "headache.severity": "How painful is the headache, from 0 to 10?",
  "pain.location": "Where does it hurt?",
  "pain.severity": "How bad is the pain, from 0 to 10?",
  "energy.energy": "How is your energy, from 0 to 10?",
  "sleep.hours": "How many hours did you sleep?",
  "nap.minutes": "How long was the nap, in minutes?",
  "mood.mood": "How is your mood, from 0 to 10?",
  "recap.overall": "How was today overall, from 0 to 10?",
  "medication.name": "Which medicine was it?",
  "food.meal": "Which meal was it: breakfast, lunch, dinner or a snack?",
  "food.items": "What did you have?",
  "bowel.bristol": "What type was it, 1 to 7 on the Bristol scale? You can say hard, normal or runny.",
  "period.flow": "How heavy is the bleeding: spotting, light, medium or heavy?",
  "appointment.kind": "Who was it with: a GP, nurse, specialist, urgent care or a test?",
  "bladder.kind": "Was it a wee, a leak or a drink?",
};

function isEmpty(v: FieldValue) {
  return v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);
}

function shown(f: Field, values: Record<string, FieldValue>) {
  if (!f.showIf) return true;
  const v = values[f.showIf.field];
  return Array.isArray(v) ? v.some((x) => f.showIf!.in.includes(x)) : typeof v === "string" && f.showIf.in.includes(v);
}

/** What the form needs that wasn't said. A guess from the fuzzy pass is asked as "Did you mean ...?". */
export function questionsFor(d: Draft): Question[] {
  const hint = d.hint;
  if (hint?.rejected) return [];
  const label = hint?.suggestField ? hint.suggestLabel : undefined;
  const ask = (f: Field) => {
    if (label && hint?.suggestField === f.id) return { field: f.id, ask: `Did you mean ${label}? Say yes, or tell me what it was.`, suggest: label };
    return { field: f.id, ask: f.id === "location" && hint?.region ? "Which side, left or right?" : (ASK[`${d.tracker}.${f.id}`] ?? `${f.label}?`) };
  };
  const qs = TRACKER_MAP[d.tracker].fields.filter((f) => f.required && shown(f, d.values) && isEmpty(d.values[f.id])).map(ask);
  // Some guesses fill no field (a headache heard as "migrane"): they are confirmed on their own.
  if (label && hint?.suggestField === "confirm") qs.unshift({ field: "confirm", ask: `Did you mean a ${label}? Say yes or no.`, suggest: label } as Question);
  return qs;
}

const YES = /^(?:yes|yeah|yep|yup|yea|correct|right|that's right|that is right|exactly|sure|ok|okay|please)\b/;
const NO = /^(?:no|nope|nah|not)\b/;

const SINGLE_WORDS: Record<string, [RegExp, string][]> = {
  "food.meal": MEALS,
  "period.flow": [[/\bspotting\b/, "spotting"], [/\bflooding\b/, "flooding"], [/\bheavy\b/, "heavy"], [/\bmedium|moderate|normal\b/, "medium"], [/\blight\b/, "light"], [/\bnone|no bleeding\b/, "none"]],
  "appointment.kind": APPT_PLACE,
  "bladder.kind": [[/\bleak|accident\b/, "leak"], [/\bwee|pee|urinat\w*\b/, "wee"], [/\bdrink\b/, "drink"]],
  "drink.type": DRINK_TYPES.map((d) => [new RegExp(`\\b(?:${d.re})\\b`), d.type] as [RegExp, string]),
};

/** Fold an answer to one question into the draft. Returns the draft unchanged if the answer didn't help. */
export function answerQuestion(d: Draft, field: string, answer: string): Draft {
  const raw = answer.trim();
  const t = normalise(raw);
  const guess = d.hint?.suggestField;
  if (guess && (field === guess || field === "confirm")) {
    const { suggestValue } = d.hint!;
    const rest = Object.fromEntries(Object.entries(d.hint!).filter(([k]) => !k.startsWith("suggest")));
    const settled = (values: Record<string, FieldValue>, extra: Record<string, string> = {}): Draft => {
      const hint = { ...rest, ...extra };
      return { id: d.id, tracker: d.tracker, source: d.source, ...(d.at ? { at: d.at } : {}), ...(d.allDay ? { allDay: true } : {}), values, ...(Object.keys(hint).length ? { hint } : {}) };
    };
    if (YES.test(t)) return settled(field === "confirm" ? d.values : { ...d.values, [field]: field === "symptoms" ? suggestValue!.split(",") : suggestValue! });
    if (NO.test(t) && field === "confirm") return settled(d.values, { rejected: "1" });
    if (NO.test(t)) return settled(d.values);
  }
  const f = TRACKER_MAP[d.tracker].fields.find((x) => x.id === field);
  if (!f) return d;
  // A bare yes or no is never the name of a medicine or a note.
  if (YES.test(t) && t.split(" ").length === 1 && (f.type === "text" || f.type === "textarea")) return d;
  let value: FieldValue;
  switch (f.type) {
    case "scale": {
      const n = t.match(/\b(\d{1,2}(?:\.\d)?)\b/);
      const positive = ["energy", "mood", "recap", "sleep"].includes(d.tracker) && field !== "pain";
      value = n && Number(n[1]) <= 10 ? Number(n[1]) : wordScore(t, positive ? POSITIVE_WORDS : SEVERITY_WORDS);
      break;
    }
    case "number": {
      const mins = durationsMin(t);
      const bare = t.match(/\b(\d+(?:\.\d+)?)\b/);
      if (f.unit === "mins") value = mins[0] ?? (bare ? Number(bare[1]) : undefined);
      else if (f.unit === "hours") value = mins.length && /\b(?:min|minutes|hour|hours|hrs?)\b/.test(t) ? Math.round((mins[0] / 60) * 10) / 10 : bare ? Number(bare[1]) : undefined;
      else value = bare ? Number(bare[1]) : undefined;
      break;
    }
    case "single": {
      const table = SINGLE_WORDS[`${d.tracker}.${field}`];
      value = table?.find(([re]) => re.test(t))?.[1];
      if (value === undefined && "options" in f) value = f.options.find((o) => t.includes(o.label.toLowerCase()) || t === o.value)?.value;
      break;
    }
    case "bodymap": {
      const base = d.hint?.region;
      const { ids } = bodyRegions(t, base);
      if (ids.length) {
        value = ids;
      } else if (base) {
        const side = sideWords(t);
        value = [side.l ? `${base}-l` : "", side.r ? `${base}-r` : ""].filter(Boolean);
      }
      break;
    }
    case "headmap": {
      const { ids } = headRegions(t, d.hint?.region);
      value = ids.length ? ids : undefined;
      break;
    }
    case "bristol":
      value = bristolFrom(t) ?? (/^\s*([1-7])\s*$/.test(t) ? Number(t) : undefined);
      break;
    case "symptoms": {
      const ids = symptomIds(t);
      value = ids.length ? ids : undefined;
      break;
    }
    case "text":
    case "textarea":
      value = raw;
      break;
    default:
      value = undefined;
  }
  if (isEmpty(value)) return d;
  const { hint, ...rest } = d;
  // Answering the question in your own words settles any guess made for that field.
  const kept = hint && field !== "location" ? Object.fromEntries(Object.entries(hint).filter(([k]) => !(field === hint.suggestField && k.startsWith("suggest")))) : undefined;
  return { ...rest, ...(kept && Object.keys(kept).length ? { hint: kept } : {}), values: { ...d.values, [field]: value } };
}

/** The first thing still worth asking, across all drafts. Several drafts missing the same thing are asked once. */
export function nextQuestion(drafts: Draft[]): { draft: Draft; question: Question } | null {
  for (const d of drafts) {
    const q = questionsFor(d)[0];
    if (q) return { draft: d, question: q };
  }
  return null;
}

/** Apply an answer to every draft that is missing the same thing (two naps, one length). */
export function answerAll(drafts: Draft[], target: Draft, field: string, answer: string): Draft[] {
  return drafts.map((d) => (d.id === target.id || (d.tracker === target.tracker && isEmpty(d.values[field]) && questionsFor(d).some((q) => q.field === field)) ? answerQuestion(d, field, answer) : d));
}
