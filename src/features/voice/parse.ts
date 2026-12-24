/**
 * Voice logging, the plain way: turn what someone said (or typed) into draft
 * diary entries using keyword lists, regular expressions and number and time
 * parsing. No language model and no network: everything runs on the device.
 *
 * `parseUtterance` returns drafts, ready to pre-fill the normal forms. A
 * draft can be missing something the form needs; `questionsFor` says what to
 * ask, and `answerQuestion` fills it in from the next thing said.
 */
import type { FieldValue } from "@/lib/db";
import { TRACKER_MAP, type Field, type TrackerId } from "@/lib/trackers";
import {
  BODY_PARTS, DRINK_CONTAINERS, DRINK_TYPES, DRINK_VERBS, DRUGS, EAT_VERBS, FOOD_CONTAINS, HEAD_PARTS, POSITIVE_WORDS, SEVERITY_WORDS, SYMPTOM_TERMS, TOOK_VERBS, VOLUME_UNITS,
} from "./lexicon";
import { drinkTag, hasVerb, negatedBefore, parsed, verbs } from "./nlp";
import { ALL_DAY, durationsMin, findScore, normalise, scoreAfter, wordScore } from "./numbers";
import { fuzzyHits, type FuzzyHit } from "./fuzzy";
import { findTime, findTimes, type TimeHit } from "./times";
import { PART, clauses } from "./segment";
import { settle, tidy } from "./tidy";
import { doseOf, type DoseFrom } from "./doses";
import { link } from "./link";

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
  /** For a medicine: the id of the entry it was taken for. */
  for?: string;
  /** For a medicine: the dose is an assumption, and this is where it came from. The form says so. */
  doseFrom?: DoseFrom;
}

export interface Question {
  field: string;
  ask: string;
  /** A guess the walker can confirm with one tap ("naproxen"): the fuzzy pass made it, nothing is filled in yet. */
  suggest?: string;
}

type Part = Omit<Draft, "id" | "source">;
type Ctx = { now: Date; time: TimeHit | null; allDay?: boolean; eatVerb?: boolean; /** The whole thing has a verb for taking medicine, so "paracetamol at 12pm" after it counts. */ tookVerb?: boolean };


/* ---------- Drinks ---------- */

/** quantity, size, container, "of", drink. */
const DRINK_PATTERN = "(#Value|a|an|another|some)? (small|large|big|tall|huge)? #DrinkContainer? of? #Drink+";
const SIZE = /^(?:small|large|big|tall|huge)$/;

/** "had", "drinking", "finished", "got through", or the word "cuppa" itself. */
const drinkVerb = (t: string) => hasVerb(t, DRINK_VERBS) || /\bcuppa\b|\bgot through\b|\bdowned\b|\bmade me\b|\bonly\b|\bjust\b/.test(t);

function drinks(t0: string, ctx: Ctx): Part[] {
  const t = t0.replace(/\bhot water bottles?\b|\blike water\b|\bwater (?:tablets?|works)\b|\bchippy tea\b|\b(?:for|my|cooked|made) tea\b(?= (?:i had|we had|with|and)|$)/g, "")
    // One drink, not two: "a pint of water with electrolytes in it".
    .replace(/\bwater with (?:some |my |added )?electrolytes?\b(?: in(?: it)?)?/g, "electrolytes");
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
    const qty = qtyText && /^\d/.test(qtyText) ? parseFloat(qtyText) : 1;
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
    // "loads of water" is not a glass: no amount is better than a made-up one.
    const vague = !qtyText && !container && /\b(?:loads|lots|plenty|tons|gallons|bit|sips?|gulps?) of$/.test(t.slice(0, t.indexOf(terms.find((x) => x.tags?.has("Drink"))!.normal)).trim());
    const values: Record<string, FieldValue> = vague ? { type: kind.type } : { type: kind.type, amount: ml };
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

const nightKip = (t: string) => /\bkip\b/.test(t) && !/\b(?:nap|afternoon|lunch|quick|sofa)\b/.test(t) && (durationsMin(t)[0] ?? 0) >= 150;
const NAP_RE = /\b(?:nap(?:s|ped|ping)?|dozed|dozing|siesta|snoozed?|power nap|slept it off|sleeping it off|nodded off|nodding off|forty winks|kip)\b/;
const SLEEP_RE = /\b(?:slept|sleep|sleeping|asleep|insomnia|up all night|tossed n turned)\b|\b(?:bed|up|woke|woken|awake|sleep) (?:at|from) \d|\b(?:kept|keep) waking\b|\b(?:awful|terrible|dreadful|rough|bad|good|great|restless|horrible) night\b|\b(?:went|got|going) to (?:bed|sleep)\b|\bhours of sleep\b/;

function naps(t: string, ctx: Ctx): Part[] {
  if (!NAP_RE.test(t)) return [];
  // "4 hours kip" is a night, "a kip for an hour this afternoon" is a nap.
  if (nightKip(t)) return [];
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

function sleep(t0: string): Part[] {
  const t = t0.replace(/\b(?:could|can|want to|wanted to|need to|trying to|try to) sleep\b(?! last night)(?= all| for|$)/g, (m) => (/\bcan\b|could\b/.test(m) && /n't/.test(t0) ? m : ""));
  // "managed 6 hours last night": hours of what goes without saying.
  const bareNight = /^(?:i |only |just |last night |got |managed |had |about |around |maybe )+\d+(?:\.\d+)? hours?(?: last night| maybe| tops| max| if that)?$/.test(t);
  if (!SLEEP_RE.test(t) && !bareNight && !nightKip(t) && !/\bwoke up (?:\d+ times|refreshed|unrefreshed|tired|exhausted|feeling (?:tired|exhausted))\b/.test(t)) return [];
  if (NAP_RE.test(t) && !nightKip(t) && (!/\bslept\b|\bsleep\b/.test(t) || /\bslept it off\b/.test(t))) return [];
  const values: Record<string, FieldValue> = {};
  const mins = durationsMin(t);
  const afternoon = /\b(?:afternoon|lunch)\b/.test(t);
  // "Went back to bed and slept another 2 hours" is not the whole night.
  if (/\banother \d/.test(t)) mins.length = 0;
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
  if (/\bwink of sleep\b|\b(?:no|zero) sleep\b|\bdidn't sleep at all\b|\bup all night\b/.test(t) && values.hours === undefined) values.hours = 0;
  // Times: "from 11pm to 6am", "went to bed at 11 and got up at 7".
  const range = t.match(/\bfrom (\d{1,2})(?::(\d{2}))?\s*(am|pm)? to (\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/);
  const bed = t.match(/\b(?:went to bed|went bed|going to bed|got into bed|bed) (?:at|by|around|about) (\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  const up = t.match(/\b(?:(?:got up|woke up|woke|awake|up) (?:at|by|around|about)|(?:slept|asleep|up) (?:till|until|in till|in until)) (\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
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
  else if (/\b(?:slept|sleep was) (?:really |very |so )?(?:bad(?:ly)?|poor(?:ly)?|restless(?:ly)?|rubbish|rough|terribl[ey])\b|\btossed n turned\b|\b(?:rubbish|poor|bad) sleep\b|\b(?:didn't|not) sleep(?:ing)? (?:very |that |so |too )?(?:well|great|good)\b|\brough night\b|\b(?:really |very )restless\b|\bsleep was (?:bad|poor|rubbish)\b|\brestless night\b|\bbad night\b/.test(t)) values.quality = 3;
  else if (/\b(?:slept|sleep was) (?:really |very |so )?(?:great|brilliantly|like a (?:log|baby|rock)|soundly|wonderfully)\b|\bgreat (?:night|sleep)\b/.test(t)) values.quality = 9;
  else if (/\b(?:slept|sleep was) (?:really |very |so )?(?:well|good|fine)\b|\bgood (?:night|sleep)\b/.test(t)) values.quality = 7;
  if (/\b(?:unrefreshed|not refreshed|wasn't refreshed|didn't feel rested|not rested|woke up (?:tired|exhausted|unrefreshed)|woke up feeling (?:tired|exhausted))\b/.test(t)) values.refreshed = "no";
  else if (/\brefreshed\b|\bwoke up feeling (?:great|good|rested)\b/.test(t)) values.refreshed = "yes";
  const wk = t.match(/\bwoke(?: up)?(?: about| maybe| like)? (\d+)(?: or \d+)? times\b|\bwoken (?:up )?(\d+) times\b|\bwaking (?:up )?(\d+) times\b|\bup (\d+) times\b/);
  if (wk) values.wakings = Number(wk[1] ?? wk[2] ?? wk[3] ?? wk[4]);
  return [{ tracker: "sleep", values }];
}

/* ---------- Pain, headache, regions ---------- */

/** One stray number in a phrase about how bad something is ("knee pain left side 5") is the score. */
function loneNumber(t: string): number | undefined {
  const all = [...t.matchAll(/\b(\d{1,2})\b(?!\s*(?:hours?|hrs?|h\b|mins?|minutes?|am\b|pm\b|times?|mg|mcg|ml|l\b|litres?|:|%|days?|weeks?|\w+ ago|(?:big |small )?(?:glass|cup|mug|coffee|tea|paracetamol|ibuprofen|tablet)))/g)].map((m) => Number(m[1]));
  return all.length === 1 && all[0] <= 10 ? all[0] : undefined;
}

function severity(t: string, anchor?: RegExp): number | undefined {
  return (anchor ? scoreAfter(t, anchor) : undefined) ?? findScore(t) ?? loneNumber(t) ?? wordScore(t, SEVERITY_WORDS);
}

function sideWords(t: string): { l: boolean; r: boolean } {
  const both = /\bboth\b/.test(t);
  return { l: both || /\bleft\b/.test(t), r: both || /\bright\b/.test(t) };
}

const partsHere = (t: string) => (t.match(new RegExp(`\\b${PART}\\b`, "g")) ?? []).length;
const sidesHere = (t: string) => new RegExp(`\\b(?:left|right) (?:side )?(?:of (?:my |the )?)?${PART}\\b`).test(t);

/** The side said right beside a body part: "left knee", "knee left", "knee the left one", "both my hips". */
function sideOf(t: string, part: string): { l: boolean; r: boolean } | null {
  const w = part.replace(/^(?:lower|upper) /, "");
  const m =
    t.match(new RegExp(`\\b(left|right|both)(?: of)?(?: my| the)?(?: lower| upper)? ${w}\\b`)) ??
    t.match(new RegExp(`\\b${w} (?:pain )?(?:on )?(?:the )?(left|right)\\b(?! (?:now|after|before|away|through))`)) ??
    t.match(new RegExp(`\\b${w}\\b.* the (left|right) (?:one|1)\\b`));
  return m ? { l: m[1] !== "right", r: m[1] !== "left" } : null;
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
    if (taken.some((x) => x.includes(m[0])) && !(p.id === "lower-back")) continue;
    if (p.id === "lower-back" && ids.includes("upper-back") && !/lower back/.test(t)) continue;
    taken.push(m[0]);
    if (!p.sided) {
      ids.push(p.id);
      continue;
    }
    const plural = p.plural?.test(t);
    // "right shoulder and left knee": a side said next to this part is this part's. Otherwise any side said counts.
    const near = sideOf(t, m[0]) ?? (partsHere(t) > 1 && sidesHere(t) ? (plural ? { l: true, r: true } : { l: false, r: false }) : side);
    const l = near.l || (!!plural && !near.r);
    const r = near.r || (!!plural && !near.l);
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

const HEADACHE_RE = /\bheadaches?\b|\bmigraines?\b|\bhead (?:is |was |has been |really |still |just )*(?:pounding|throbbing|hurts?|hurting|splitting|aching|banging|killing|feels like (?:it's )?(?:in a vice|going to|a))\b|\b(?:pain|ache|pressure) in (?:my |the )head\b|\bhead pain\b|\bhead is (?:about |around |like |maybe |still |at )*(?:a |an )?\d/;
const PAIN_STRONG = /\b(?:pains?|painful|hurts|hurting|hurt|cramps?|cramping|aching)\b/;
const PAIN_WEAK = /\b(?:ache|aches|ached|achy|sore|soreness|stiff|stiffness|stabbing|throbbing|killing me|in bits|playing up|screaming|swollen|burning|in agony|flaring|is gone|gone again|dodgy)\b/;
/** Words that give a number to something other than pain, so "knee 5" is not read out of "numb hands 5". */
const NOT_PAIN = /\b(?:energy|mood|stress(?:ed)?|anxi\w+|sleep|slept|poo|type|numb\w*|pinsandneedles|rash|tight|cold|itchy|walk\w*|hours?|ml|years?|old|times)\b/;
const PART_RE = new RegExp(`\\b${PART}\\b`);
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
  if ((HEADACHE_RE.test(t) && !/\b(?:pain|ache|sore|stiff) (?:in|on) my (?!head)/.test(t)) || /\bperiod\b|\bmenstrual\b|\b(?:light|medium|heavy|normal) flow\b/.test(t) || /\bchest pain\b|\bpinsandneedles\b/.test(t) || (symptomIds(t).includes("light-sensitivity") && (/\beyes?\b/.test(t) || !PART_RE.test(t)))) return [];
  const strong = PAIN_STRONG.test(t);
  // "right shoulder is a 4", "knees 7": a sore place and a number is enough.
  const rated = PART_RE.test(t) && !NOT_PAIN.test(t.replace(/\b\d+(?:\.\d+)? (?:hours?|minutes?|mins?) ago\b/g, "")) && (findScore(t) ?? loneNumber(t)) !== undefined && !symptomIds(t).length && !drinks(t, ctx).length;
  if (!strong && !PAIN_WEAK.test(t) && !rated) return [];
  if (/\bjoint pain\b|\bmuscle pain\b/.test(t)) return [];
  const { ids, needSide } = bodyRegions(t);
  if (!strong && !ids.length && !needSide) return [];
  const values: Record<string, FieldValue> = {};
  if (ids.length) values.location = ids;
  const sev = severity(t, /pain|hurts|hurting|ache|aching|sore/) ?? (/\bkilling me\b|\bin bits\b|\bscreaming\b/.test(t) ? 8 : undefined);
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
  for (const m of t.matchAll(ANY_DRUG)) {
    const c = DRUGS.find((d) => new RegExp(`^(?:${d.re})$`).test(m[0]))?.headacheClass;
    if (c) classes.add(c);
  }
  if (/\bpainkillers?\b/.test(t)) classes.add("simple");
  if (classes.size) values.medClass = [...classes];
  const feel: string[] = [];
  return [{ tracker: "headache", values: feel.length ? { ...values, feel } : values, ...(needSide && !ids.length ? { hint: { region: needSide } } : {}), ...timeOf(ctx) }];
}

/* ---------- Medicines ---------- */

/** "took", "taken", "popped", "had": any form of these verbs counts (compromise matches on the root). */
const TOOK = verbs(TOOK_VERBS);
const NOT_MEDS = /^(?:a nap|a shower|a bath|a break|a walk|a rest|my time|some time|a look|a day|the day|care|it easy|off|a moment|the bus|the train|a while|a minute|a seat|part|photos?|notes?|the dog)\b/;
/** Longest names first, so "vitamin b12" is not read as "vitamin b". */
const DRUG_NAMES = DRUGS.flatMap((d) => d.re.split("|")).sort((a, b) => b.length - a.length).join("|");
const ANY_DRUG = new RegExp(`\\b(?:${DRUG_NAMES})\\b`, "g");
const TOOK_NEAR = /\b(?:took|taken|take|taking|popped|popping|had|have|having|swallowed|used|using|needed|need|applied|injected|started|put|after)\b(?:\s+[^\s]+){0,4}\s*$/;
const negatedBefore2 = (lead: string) => /\b(?:no|not|without|never|n't|instead of|rather than)(?:\s+\S+){0,2}\s*$/.test(lead);
const BARE_DRUG = new RegExp(`^((?:\\d+ |a |an |my |some |another |the |more |of |couple |morning |evening |usual )*)(${DRUG_NAMES})\\b`);
const BARE_DRUG_NOT = /\b(?:gives?|gave|makes?|causes?|helps|prescription|level|levels|from|order|buy|bought|deficien\w+)\b/;

function medicines(t: string, ctx: Ctx): Part[] {
  const out: Part[] = [];
  const seen = new Set<string>();
  const dose = t.match(/(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml|units?)\b/);
  const spots = [...t.matchAll(ANY_DRUG)].map((m) => [m.index, m.index + m[0].length] as const);
  const mk = (name: string, kind?: string, at?: number): Part => {
    const values: Record<string, FieldValue> = {};
    if (name) values.name = name;
    const i = spots.findIndex(([s]) => s === at);
    const { dose: amount, from } = i >= 0 ? doseOf(t, name, spots[i][0], spots[i][1], spots[i - 1]?.[1] ?? 0, spots[i + 1]?.[0] ?? t.length) : { dose: dose ? `${dose[1]}${dose[2]}` : undefined, from: undefined };
    if (amount) values.dose = amount;
    if (kind) values.kind = kind;
    return { tracker: "medication", values, ...(from ? { doseFrom: from } : {}), ...timeOf(ctx) };
  };
  // A verb, then up to four words, then the medicine; any more named after it are part of the same list.
  let after = -1;
  if (!BARE_DRUG_NOT.test(t)) {
    for (const m of t.matchAll(ANY_DRUG)) {
      const lead = t.slice(0, m.index);
      const near = after >= 0 ? t.slice(after, m.index).trim().split(/\s+/).length <= 4 : TOOK_NEAR.test(lead);
      if (!near || negatedBefore2(lead)) continue;
      after = m.index + m[0].length;
      const entry = DRUGS.find((d) => new RegExp(`^(?:${d.re})$`).test(m[0]));
      const name = entry?.name || m[0].replace(/\b\w/g, (c) => c.toUpperCase());
      if (!entry || seen.has(name)) continue;
      seen.add(name);
      out.push(mk(name, entry.kind, m.index));
    }
  }
  const doc = parsed(t);
  if (!out.length) {
    // Note form, and the rest of a list: "paracetamol 8am", "ibuprofen 400mg", "took A at 8am, B at 12pm".
    const bare = t.match(BARE_DRUG);
    if (bare && (ctx.tookVerb || dose || !!ctx.time || /^\d/.test(t) || t === bare[2]) && !BARE_DRUG_NOT.test(t)) {
      const entry = DRUGS.find((d) => new RegExp(`^(?:${d.re})$`).test(bare[2]));
      if (entry) out.push(mk(entry.name || bare[2].replace(/\b\w/g, (c) => c.toUpperCase()), entry.kind, bare[1].length));
    }
  }
  if (!out.length) {
    doc.match(`${TOOK} (my|some|the) (meds|medication|medicine|tablets|pills)`).forEach((m) => {
      if (!out.length && !negatedBefore(doc, m)) out.push(mk(""));
    });
    const named = t.match(/\b(?:took|taken|popped)\s+my\s+([a-z][a-z-]{3,})\b/);
    if (!out.length && named && !NOT_MEDS.test(`${named[1]}`) && !/^(?:meds|medication|medicine|medicines|tablets|pills|time|day|nap|electrolytes?|mind|breath|dog|kids|mum|dad|daughter|son|wife|husband|temperature|blood|pulse|bath|shower|lunch|dinner|breakfast|coat|shoes|car|energy|sleep|headache|pain|last|first|usual|morning|evening|night)$/.test(named[1])) out.push(mk(named[1].replace(/^\w/, (c) => c.toUpperCase())));
  }
  return out;
}

/* ---------- Energy, mood, recap ---------- */

const ENERGY_WORD = /\benergy\b|\b(?:tired|tiredness|exhausted|exhaustion|fatigued?|drained|wiped out|wiped|shattered|sluggish|knackered|worn out|zonked|wrecked|cream crackered|dead on (?:my|me) feet|running on empty|stayed in bed|in bed all day)\b/;

function energy(t0: string, ctx: Ctx): Part[] {
  const t = t0.replace(/\bwoke up (?:feeling )?(?:tired|exhausted|unrefreshed)\b/g, "").replace(/\benergy drinks?\b/g, "");
  const trigger = ENERGY_WORD.test(t) || /\bcrash(?:ed)?\b/.test(t);
  if (!trigger) return [];
  // Tiredness mentioned in passing next to another diary's own words is that diary's business.
  if (/\bfeel(?:ing)? sick\b/.test(t) && !/\benergy\b/.test(t)) return [];
  const values: Record<string, FieldValue> = {};
  const hasWord = /\benergy\b/.test(t) || ENERGY_WORD.test(t);
  if (hasWord || (/\bcrash/.test(t) && findScore(t) !== undefined)) {
    const s = scoreAfter(t, /energy|energy levels?/) ?? findScore(t) ?? wordScore(t, POSITIVE_WORDS);
    if (s !== undefined) values.energy = s;
  }
  if (/\bcrash(?:ed)?\b/.test(t)) values.crash = /\bsevere|bad|terrible\b/.test(t) ? "severe" : /\bmild|small|slight\b/.test(t) ? "mild" : "moderate";
  if (/\b(?:in bed all day|bedbound|bed bound|stayed in bed|bed all day)\b/.test(t)) values.activity = "bed";
  else if (/\b(?:resting all day|rested all day|lay down all day|took it easy)\b/.test(t)) values.activity = "rest";
  else if (/\b(?:busy day|pushed through|overdid it)\b/.test(t)) values.activity = "busy";
  return [{ tracker: "energy", values, ...timeOf(ctx) }];
}

const MOOD_TRIGGER = /\bmood\b|\b(?:feeling|felt|feel|been)\s+(?:really |very |a bit |so )?(?:low|down|sad|depressed|happy|cheerful|great|good|anxious|stressed|irritable|miserable|tearful|teary|hopeful|upbeat|calm|fed up)\b|\bfed up\b|\bin tears\b|\bcried\b|\b(?:stressed|stress|anxious|anxiety|depressed|tearful|miserable|panicky|teary)\b/;

function mood(t: string, ctx: Ctx): Part[] {
  if (!MOOD_TRIGGER.test(t)) return [];
  const values: Record<string, FieldValue> = {};
  const m = scoreAfter(t, /mood/);
  if (m !== undefined) values.mood = m;
  else if (/\bmood\b|\b(?:feeling|felt|feel|been)\b/.test(t) && !/\b(?:stressed|stress|anxious|anxiety)\b/.test(t)) {
    const s = findScore(t) ?? wordScore(t, POSITIVE_WORDS);
    if (s !== undefined) values.mood = s;
  } else if (/\b(?:depressed|miserable|tearful|teary|cried|in tears)\b/.test(t)) values.mood = 2;
  else if (/\b(?:low|down|sad|fed up)\b/.test(t) && !/\b(?:stress|anxi)/.test(t)) values.mood = 3;
  const lvl = (re: RegExp) => scoreAfter(t, re) ?? (/\bmood\b/.test(t) ? undefined : (findScore(t) ?? loneNumber(t))) ?? (/\b(?:really|very|extremely|so) (?:stressed|anxious)\b/.test(t) ? 8 : /\ba bit (?:stressed|anxious)\b/.test(t) ? 4 : 6);
  if (/\bstress(?:ed)?\b/.test(t)) values.stress = lvl(/stress(?:ed)?/);
  if (/\banxi(?:ous|ety)\b|\bpanicky\b/.test(t)) values.anxiety = lvl(/anxi(?:ous|ety)/);
  return [{ tracker: "mood", values, ...timeOf(ctx) }];
}

const DAY_WORDS: [RegExp, number][] = [
  [/\bnot (?:a |the |been a )?(?:great|good|best)\b/, 4],
  [/\bnot (?:a |the )?(?:worst|bad)\b/, 5],
  [/\b(?:terrible|awful|dreadful|horrible)\s+(?:day|one)\b/, 2],
  [/\b(?:bad|rough|tough|hard|difficult|poor|rubbish)\s+(?:day|one)\b/, 3],
  [/\b(?:okay|ok|average|so-so|alright|fine|middling)\s+(?:day|one)\b/, 5],
  [/\b(?:good|decent|nice)\s+(?:day|one)\b/, 7],
  [/\b(?:great|brilliant|fantastic|best)\s+(?:day|one)\b/, 9],
];

function recap(t: string, ctx?: Ctx): Part[] {
  if (/\b(?:energy|mood|headache|migraine|pain|slept|sleep)\b/.test(t) && !/\boverall\b|\bday\b|\brecap\b/.test(t)) return [];
  const trigger =
    /\b(?:end of day|end-of-day|daily|day) recap\b|\brecap\b|\b(?:rate|give|score|rating)\b.*\b(?:today|the day|my day)\b|\b(?:today|the day|my day)\s+(?:was|has been|felt|went)\s+(?:a |an |about |just |really |pretty |very |quite |so |ok|good|great|bad|rough|awful|terrible|rubbish|alright|\d)|\b(?:good|great|bad|rough|tough|rubbish|awful|terrible|horrible|dreadful|decent|okay|ok|alright|brilliant|best|worst) day\b|\bday (?:was|rated)\b|\boverall\b.*\b(?:today|day)\b|\b(?:today|day)\b.*\boverall\b/.test(t);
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
  // "Yesterday was a good day" belongs to yesterday.
  return [{ tracker: "recap", values, allDay: true, ...(ctx && /\byesterday\b/.test(t) && !NOW.test(t) ? timeOf(ctx) : {}) }];
}

/* ---------- Symptoms, food, bowel, bladder, period, appointments ---------- */

/** Every symptom named in the text, in the order of the lexicon. */
function symptomIds(t: string): string[] {
  const doc = parsed(t);
  const ids = SYMPTOM_TERMS.filter((s) => doc.has(`(${s.say.join("|")})`)).map((s) => s.id);
  // "sick 4", "so sick, a 6": rated like that, sick means feeling sick.
  if (!ids.includes("nausea") && !ids.includes("vomiting") && /^(?:(?:and|really|so|very|full|a bit|still) )*sick(?: about| a| like| maybe| around)* \d/.test(t)) ids.push("nausea");
  return ids;
}

function symptoms(t: string, ctx: Ctx): Part[] {
  const ids = symptomIds(t);
  if (!ids.length) return [];
  if (ids.includes("diarrhoea") && /\b(?:poo|stool|toilet|loo|bowel)\b/.test(t)) return [];
  if (ids.includes("constipation") && /\b(?:poo|stool|toilet|loo|bowel)\b/.test(t)) return [];
  // "headache 6 feel sick": the number belongs to the headache or the painful part, not to this.
  const shared = (HEADACHE_RE.test(t) || /\bpain\b/.test(t)) && !/\bpinsandneedles\b|\bjoint pain\b|\bmuscle pain\b|\bchest pain\b/.test(t);
  const sev = shared ? undefined : (findScore(t) ?? loneNumber(t) ?? wordScore(t, SEVERITY_WORDS));
  const values: Record<string, FieldValue> = { symptoms: ids };
  if (sev !== undefined) values.severity = sev;
  return [{ tracker: "symptom", values, ...timeOf(ctx) }];
}

const eatVerb = (t: string) => hasVerb(t, EAT_VERBS);
const MEALS: [RegExp, string][] = [
  [/\bchippy tea\b|\bfor (?:my )?tea\b/, "dinner"],
  [/\bbreakfast\b/, "breakfast"],
  [/\blunch(?:time)?\b/, "lunch"],
  [/\b(?:dinner|supper)\b/, "dinner"],
  [/\bsnack(?:ed)?\b/, "snack"],
];

function food(t: string, ctx: Ctx): Part[] {
  const doc = parsed(t);
  // "toast for breakfast", "a banana at 11am", "lunch soup": no verb needed when the meal or time is said with it.
  const noted = /\bfor (?:my )?(?:breakfast|lunch(?:time)?|dinner|supper|tea)\b|^(?:breakfast|lunch|dinner|supper|snack)\b/.test(t) || (/^(?:a|an|some|\d)?\s*[a-z ]+ at \d/.test(t) && !!ctx.time) || (/^(?:a|an|some|\d+|flat)(?: [a-z]+){1,4}$/.test(t) && (!!ctx.eatVerb || t.split(" ").length <= 3) && drinks(t, ctx).length === 0);
  if ((!eatVerb(t) && !noted) || !doc.has("#Food") || /\b(?:cooked|made|making|buy|bought)\b/.test(t)) return [];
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
    .replace(/\b(?:for|as my|as a|at) (?:my )?(?:breakfast|lunch(?:time)?|dinner|supper|tea|a snack|snack)\b|^(?:breakfast|lunch|dinner|supper|snack)(?: was)?\b/g, "")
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
  if (/\b(?:watery|liquid|diarrh?oea|like water)\b/.test(t)) return 7;
  if (/\b(?:runny|mushy|loose|soft blobs)\b/.test(t)) return /\brunny\b/.test(t) ? 7 : 6;
  if (/\b(?:rabbit|pellets|hard lumps)\b/.test(t)) return 1;
  if (/\b(?:hard|lumpy|constipated)\b/.test(t)) return 2;
  if (/\b(?:normal|healthy|well-formed|perfect|smooth|sausage)\b/.test(t)) return 4;
  return undefined;
}

function bowel(t: string, ctx: Ctx): Part[] {
  if (!/\b(?:poo|poos|pooed|poop|pooped|stool|stools|bowel movement|bowels?|loo|number two|been to the toilet|rush(?:ed|ing)? to the (?:toilet|loo)|toilet \d+ times|toilet i go)\b/.test(t) && !/\btype [1-7]\b/.test(t) && !(/\b(?:diarrh?oea|constipated)\b/.test(t) && /\b(?:toilet|went)\b/.test(t))) return [];
  if (symptomIds(t).includes("diarrhoea") && !/\b(?:poo|pooed|stools?|type \d|times)\b/.test(t) && /\bthe runs\b/.test(t)) return [];
  const values: Record<string, FieldValue> = {};
  const b = bristolFrom(t);
  if (b !== undefined) values.bristol = b;
  if (/\bblood(?:y)?\b/.test(t) && !/\bno blood\b|\bwithout blood\b/.test(t)) {
    values.blood = /\bmixed\b/.test(t) ? "mixed" : /\b(?:in the (?:toilet|bowl)|bowl)\b/.test(t) ? "bowl" : "paper";
  }
  if (/\b(?:urgent|urgently|urgency|rush|rushed|had to run|emergency)\b/.test(t)) values.urgency = "urgent";
  if (/\baccident\b|\bdidn't make it\b/.test(t)) values.urgency = /\b(?:nearly|almost|just)\b/.test(t) ? "urgent" : "accident";
  if (/\bmucus\b/.test(t)) values.mucus = true;
  if (/\bstrain(?:ed|ing)?\b/.test(t)) values.straining = true;
  if (/\bdidn't feel (?:finished|empty)\b|\bincomplete\b/.test(t)) values.incomplete = true;
  return [{ tracker: "bowel", values, ...timeOf(ctx) }];
}

function bladder(t: string, ctx: Ctx): Part[] {
  if (!/\b(?:wee|weed|wees|pee|peed|peeing|urinat\w*|leak(?:ed|ing|s)?|wet myself)\b/.test(t)) return [];
  if (/\bgas leak\b|\btap\b|\broof\b|\bneeding to pee\b|\bpee(?:ing)? (?:a lot|often|loads)\b/.test(t)) return [];
  const values: Record<string, FieldValue> = { kind: /\bleak|wet myself\b/.test(t) ? "leak" : "wee" };
  const ml = t.match(/(\d+)\s*ml\b/);
  if (ml) values.volume = Number(ml[1]);
  return [{ tracker: "bladder", values, ...timeOf(ctx) }];
}

function period(t: string, ctx: Ctx): Part[] {
  if (/\bbleeding (?:from|gums|nose)\b|\bnose ?bleed/.test(t)) return [];
  if (!/\bperiods?\b|\bcame on (?:today|this morning|yesterday|last night|really|heavy)\b|^(?:just |i )*came on$|\b(?:flooded|soaked|leaked) through\b|\bbleeding\b|\bspotting\b|\bmenstrua\w+\b|\b(?:light|medium|heavy|normal) flow\b/.test(t)) return [];
  if (/\bheavy periods\b/.test(t) && !/\b(?:today|started|got)\b/.test(t)) return [];
  const values: Record<string, FieldValue> = {};
  if (/\bflooding\b|\bflooded\b|\bsoak(?:ed|ing) through\b|\bleak(?:ed|ing) through\b/.test(t)) values.flow = "flooding";
  else if (/\bspotting\b/.test(t)) values.flow = "spotting";
  else if (/\bheavy\b/.test(t)) values.flow = "heavy";
  else if (/\blight\b/.test(t)) values.flow = "light";
  else if (/\b(?:medium|moderate|normal)\b/.test(t)) values.flow = "medium";
  else if (/\b(?:finished|ended|stopped|over)\b/.test(t)) values.flow = "none";
  const p = scoreAfter(t, /pain(?:ful)?|cramps?(?: (?:are|were))?|cramping/) ?? (/\b(?:pain|painful|cramps?|cramping)\b/.test(t) ? findScore(t) : undefined);
  if (p !== undefined) values.pain = p;
  if (/\blarge clots\b|\bbig clots\b/.test(t)) values.clots = "large";
  else if (/\bclots\b/.test(t)) values.clots = "small";
  return [{ tracker: "period", values, ...timeOf(ctx) }];
}

const APPT_PLACE: [RegExp, string][] = [
  [/\ba ?& ?e\b|\burgent care\b|\b111\b|\bwalk-in\b/, "urgent"],
  [/\bblood tests?\b|\bbloods\b|\bscan\b|\bmri\b|\bx-?ray\b|\bultrasound\b|\bcolonoscopy\b|\bendoscopy\b/, "test"],
  [/\bnurse\b|\bpharmacist\b/, "nurse"],
  [/\bspecialist\b|\bconsultant\b|\bhospital\b|\bclinic\b|\bphysio(?:therapist)?\b|\bgastroenterolog\w+\b|\bneurolog\w+\b|\bgynaecolog\w+\b|\brheumatolog\w+\b|\bcardiolog\w+\b|\bdermatolog\w+\b|\bdietitian\b|\bosteopath\b|\bpain clinic\b/, "specialist"],
  [/\bgp\b|\bdoctor\b|\bdr\b|\bsurgery\b/, "gp"],
];

function appointment(t0: string, ctx: Ctx): Part[] {
  const t = t0.replace(/, (?:\w+ ){1,3}booked\b/g, "");
  if (!/\b(?:saw|seeing|seen|visited|appointment|went to|been to|had (?:a|an|my)|attended|went for|got my|was go to|go to|today|this morning|yesterday|done)\b/.test(t)) return [];
  const kind = APPT_PLACE.find(([re]) => re.test(t));
  if (!kind) return [];
  if (/\b(?:have|got) an? appointment (?:on|next|tomorrow)\b|\btomorrow\b|\bnext (?:week|month|year|monday|tuesday|wednesday|thursday|friday)\b|\bbooked\b|\brang\b|\bring\b|\bwants\b|\bto see\b(?<!went to see)(?<!been to see)|\bin \d+ (?:weeks|months|days)\b/.test(t)) return [];
  const values: Record<string, FieldValue> = { kind: kind[1] };
  const who = t.match(/\bdr\.? ([a-z]+)\b/);
  if (who) values.with = `Dr ${who[1].replace(/^\w/, (c) => c.toUpperCase())}`;
  return [{ tracker: "appointment", values, ...timeOf(ctx) }];
}

/* ---------- Words that sounded like something ---------- */

/** The values without these fields. */
const without = (values: Record<string, FieldValue>, ...fields: string[]) => Object.fromEntries(Object.entries(values).filter(([k]) => !fields.includes(k)));

const suggestion = (field: string, value: string, label: string) => ({ suggestField: field, suggestValue: value, suggestLabel: label });

/** The words with what was heard put right: "took coco damol" becomes "took co codamol". */
const putRight = (g: string, hits: FuzzyHit[]) => hits.reduce((s, h) => s.replace(new RegExp(`\\b${h.spoken.split(" ").join("[^a-z]+")}\\b`), h.word), g);

/** The name an entry is logged under, for a drug word. */
const drugName = (h: FuzzyHit) => DRUGS[h.ref as number].name || h.word.replace(/\b\w/g, (c) => c.toUpperCase());

const NEAR_TOOK = new RegExp("\\b(?:took|taken|take|taking|popped|had|have|swallowed|used|need|needed|on|and|some|my|mg)\\b[^.]{0,24}$");

/**
 * Guesses worth making. A medicine has to follow something like "took", or have a dose or a time after it:
 * "took coco damol" does, "the nap rocks in the sun" does not.
 */
function guessesIn(text: string): FuzzyHit[] {
  return fuzzyHits(text).filter((h) => {
    const m = new RegExp(`\\b${h.spoken.split(" ").join("[^a-z]+")}\\b`).exec(text);
    if (!m) return false;
    if (h.kind !== "drug") return true;
    return NEAR_TOOK.test(text.slice(0, m.index)) || /^ (?:\d+ ?(?:mg|mcg|g|ml)\b|(?:at )?\d{1,2}(?::\d\d)? ?(?:am|pm)\b)/.test(text.slice(m.index + m[0].length));
  });
}

/** Does this clause hold the word a guess put in? */
const holds = (g: string, h: FuzzyHit) => new RegExp(`\\b${h.word}\\b`).test(g);

/**
 * Read a clause, allowing for words that sounded like a medicine, symptom or headache ("coco damol",
 * "migrane"). By now they have been put right; whatever came from a guess is kept as a draft with the
 * guessed field left empty and a hint, so the follow-up question asks "Did you mean ...?".
 */
function readClause(g: string, ctx: Ctx, guesses: FuzzyHit[]): Part[] {
  let parts = EXTRACTORS.flatMap((ex) => ex(g, ctx));
  const hits = guesses.filter((h) => holds(g, h));
  if (!hits.length) return parts;
  // A guessed medicine must not quietly fill in a headache's painkiller: that comes only from what was said properly.
  if (hits.some((h) => h.kind === "drug")) {
    const said = headache(hits.reduce((s, h) => s.replace(new RegExp(`\\b${h.word}\\b`, "g"), ""), g), ctx)[0]?.values.medClass;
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
      parts = parts.map((p) => (p.tracker === "headache" ? { ...p, hint: { ...p.hint, ...suggestion("confirm", h.word, h.word) } } : p));
    }
  }
  return parts;
}

/* ---------- Putting it together ---------- */

type Extractor = (t: string, ctx: Ctx) => Part[];
const EXTRACTORS: Extractor[] = [drinks, naps, sleep, pain, headache, medicines, energy, mood, recap, symptoms, food, bowel, bladder, period, appointment];

/** Diaries where one utterance means one entry: split-up phrases ("mood 6, stress 8") are merged. */
const MERGE: TrackerId[] = ["mood", "energy", "sleep", "recap", "period"];

let counter = 0;

export function parseUtterance(raw: string, now: Date = new Date()): Draft[] {
  const said = settle(normalise(tidy(raw)));
  if (!said) return [];
  // "End of day recap, energy 4, mood 7": the whole thing is one recap, not four diaries.
  if (/\brecap\b/.test(said)) return recap(said).map((p) => ({ ...p, id: `v${++counter}`, source: said }));
  const guesses = guessesIn(said);
  const fixed = guesses.length ? settle(putRight(said, guesses)) : said;
  // Said properly as well somewhere? Then there is nothing to ask about.
  const doubtful = guesses.filter((h) => !holds(said, h));
  const allDay = ALL_DAY.test(fixed);
  const eatVerb = hasVerb(fixed, EAT_VERBS);
  const tookVerb = TOOK_RE.test(fixed);

  const own = (clause: string): TimeHit | null => {
    const t = clause.replace(/\b(?:same|worse|better|like|than|as)(?: as| than| it was)? (?:yesterday|last night|this morning)\b/g, "");
    const hit = findTime(t, now);
    // "overdid it yesterday, paying for it today": the entry is about today.
    return hit && /\b(?:yesterday|last night)\b/.test(hit.phrase) && NOW.test(t) ? null : hit;
  };
  const ctxFor = (clause: string, time: TimeHit | null): Ctx => ({ now, time, allDay, eatVerb, tookVerb });
  // Phrases with nothing to log join the clause before them ("a headache, about a 7").
  const groups: string[] = [];
  let lead = "";
  for (const c of clauses(fixed)) {
    const ctx = ctxFor(c, own(c));
    const last = groups.at(-1) ?? "";
    // More about the last one: "went for a poo | type 4".
    if (/^(?:all |both |it was |a )*(?:type [1-7]|loose|runny|watery|hard|like water)\b/.test(c) && bowel(last, ctx).length && !/\btype \d/.test(last) && !/\bpoo\b/.test(c)) {
      groups[groups.length - 1] += `, ${c}`;
      continue;
    }
    // "had a wee 300 ml | another at 10am 250 ml".
    if (/^(?:another|again|one)?\b.*\b\d+ ml$/.test(c) && /^(?:another|again|one|\d)/.test(c) && bladder(last, ctx)[0]?.values.volume !== undefined && bladder(last, ctx)[0].values.kind === "wee" && !drinks(c, ctx).length) {
      groups.push(`wee ${c}`);
      continue;
    }
    // "paracetamol at 9am | again at 1pm", "napped at 11am for half an hour | at 2pm for an hour": the same thing again.
    if (/^(?:again |another (?:one )?|one )?at \d{1,2}(?::\d\d)? ?(?:am|pm)\b/.test(c) && own(last)) {
      const what = EXTRACTORS.flatMap((ex) => ex(last, ctx));
      if (what.length === 1 && AGAIN.includes(what[0].tracker)) {
        const same = last.replace(/\b(?:at |again )*\d{1,2}(?::\d\d)? ?(?:am|pm)\b/g, "").replace(durationsMin(c).length ? /\b(?:for )?\d+(?:\.\d+)? (?:hours?|minutes?|mins?)\b/g : /$^/, "");
        groups.push(`${same.replace(/\s+/g, " ").trim()} ${c}`);
        continue;
      }
    }
    const topical = EXTRACTORS.some((ex) => ex(`${lead} ${c}`.trim(), ctx).length > 0);
    if (topical) {
      groups.push(`${lead} ${c}`.trim());
      lead = "";
    } else if (/^(?:i |i've |just )*(?:had|got|took|have)$/.test(c)) lead += ` ${c}`;
    else if (groups.length) groups[groups.length - 1] += `, ${c}`;
    else lead += ` ${c}`;
  }
  // A time said once covers a short sentence ("took ibuprofen and had a coffee at 8am"). In a long one it only
  // belongs to its own part, or everything after "took my tablets at 8am" would be logged at 8am too.
  const leads = LEADS.test(fixed);
  const hits = findTimes(groups.join(", "), now);
  const once = hits.length && new Set(hits.map((h) => h.at.getTime())).size === 1 ? hits[0] : null;
  const pair = groups.length === 2 && /\band\b/.test(fixed);
  const shared = once && pair ? once : null;

  const drafts: Draft[] = [];
  // "Last night had a takeaway and two beers, this morning feel sick": a time said first carries on until the next one.
  let carried: TimeHit | null = null;
  for (const [i, g] of groups.entries()) {
    const mine = own(g);
    if (NOW.test(g)) carried = null;
    else if (mine && leads && (i === 0 || LEADS.test(g))) carried = /^(?:yesterday|last night)/.test(mine.phrase) || groups.length <= 3 ? mine : null;
    else if (mine) carried = null;
    const when = mine ?? (NOW.test(g) ? null : (carried ?? shared));
    for (const p of readClause(g, ctxFor(g, when), doubtful)) drafts.push({ ...p, id: `v${++counter}`, source: g });
  }
  // Quote what was said, not what it was taken for.
  const asSaid = (s: string) => doubtful.reduce((x, h) => x.replace(new RegExp(`\\b${h.word}\\b`), h.spoken), s);
  return link(enrich(mergeSingles(drafts)), now).map((d) => sane(d.hint?.suggestField ? { ...d, source: asSaid(d.source) } : d));
}

/** Whatever was misheard, a value the form itself wouldn't allow is left out, so the person is asked instead. */
function sane(d: Draft): Draft {
  const fields = new Map(TRACKER_MAP[d.tracker].fields.map((f) => [f.id, f]));
  const ok = Object.entries(d.values).filter(([k, v]) => {
    const f = fields.get(k);
    if (typeof v !== "number") return true;
    if (!Number.isFinite(v)) return false;
    if (f?.type === "scale") return v >= (f.min ?? 0) && v <= (f.max ?? 10);
    // A day's worth of drinks can pass one drink's limit, so only the plainly impossible goes.
    if (f?.type === "number") return v >= (f.min ?? 0) && v <= (f.max ?? Infinity) * (d.tracker === "drink" && k === "amount" ? 3 : 1);
    return true;
  });
  return ok.length === Object.keys(d.values).length ? d : { ...d, values: Object.fromEntries(ok) };
}

const NOW = /\b(?:today|now|currently|at the moment)\b/;
const LEADS = /^(?:\w+ )?(?:this morning|this afternoon|this evening|last night|yesterday)\b/;

/** Diaries where "again at 1pm" means one more entry. */
const AGAIN: TrackerId[] = ["medication", "nap", "drink", "bowel", "bladder"];

const TOOK_RE = /\b(?:took|taken|take|taking|popped)\b/;

/** Two symptoms said together with one number between them ("dizzy and sick, about a 5") are one entry. */
function together(o: Draft, d: Draft): boolean {
  if (o.tracker !== "symptom" || d.tracker !== "symptom" || o.hint || d.hint || o.at !== d.at) return false;
  // Chest pain and fainting stay on their own, so their safety note is about them.
  if ([o, d].some((x) => (x.values.symptoms as string[]).some((y) => y === "chest-pain" || y === "fainting"))) return false;
  const a = [...((o.values.symptoms as string[]) ?? [])].sort().join();
  const b = [...((d.values.symptoms as string[]) ?? [])].sort().join();
  return a === b || o.values.severity === undefined || d.values.severity === undefined;
}

function mergeSingles(drafts: Draft[]): Draft[] {
  const out: Draft[] = [];
  for (const d of drafts) {
    const last = out.at(-1);
    if (d.tracker === "symptom" && last && together(last, d)) {
      const ids = [...new Set([...(last.values.symptoms as string[]), ...(d.values.symptoms as string[])])];
      last.values = { ...last.values, ...d.values, symptoms: ids };
      last.source += `, ${d.source}`;
      continue;
    }
    // "fingers are swollen | sore about a 5": the second half has no place of its own.
    if (d.tracker === "pain" && last?.tracker === "pain" && !d.hint && (last.values.severity === undefined || d.values.severity === undefined) && (!d.values.location || String(d.values.location) === String(last.values.location))) {
      const character = [...new Set([...((last.values.character as string[]) ?? []), ...((d.values.character as string[]) ?? [])])];
      last.values = { ...last.values, ...d.values, ...(character.length ? { character } : {}) };
      last.source += `, ${d.source}`;
      continue;
    }
    // "pasta | cheese for dinner" is one meal.
    if (d.tracker === "food" && last?.tracker === "food" && (!last.values.meal || !d.values.meal || /^snack/.test(String(last.values.meal))) && !hasVerb(d.source, EAT_VERBS) && !/\bat \d/.test(d.source)) {
      const contains = [...new Set([...((last.values.contains as string[]) ?? []), ...((d.values.contains as string[]) ?? [])])];
      last.values = { ...last.values, ...d.values, items: [last.values.items, d.values.items].filter(Boolean).join(" and "), ...(contains.length ? { contains } : {}) };
      last.source += ` and ${d.source}`;
      continue;
    }
    // "bowels bad today | went 5 times all type 7" is one thing said in two goes.
    if (d.tracker === "bowel" && last?.tracker === "bowel" && (last.values.bristol === undefined || d.values.bristol === undefined)) {
      last.values = { ...last.values, ...d.values };
      last.source += `, ${d.source}`;
      continue;
    }
    const prior = MERGE.includes(d.tracker) ? out.find((o) => o.tracker === d.tracker) : undefined;
    if (prior) {
      // A number beats a word ("feeling tired, energy a 3"), whichever came first.
      const words = Object.entries(d.values).filter(([k, v]) => !(typeof v === "number" && prior.values[k] !== undefined && !/\d/.test(d.source) && /\d/.test(prior.source)));
      const flow = [prior.values.flow, d.values.flow].filter(Boolean) as string[];
      prior.values = { ...prior.values, ...Object.fromEntries(words) };
      if (d.tracker === "period" && flow.includes("flooding")) prior.values.flow = "flooding";
      prior.source += `, ${d.source}`;
      if (!prior.at && d.at) prior.at = d.at;
    } else out.push(d);
  }
  return out;
}

/** Things said in one part that belong to another. */
function enrich(drafts: Draft[]): Draft[] {
  // "Medium flow, a bit of cramping about a 3": cramps next to a period are the period's pain, not a body pain.
  const per = drafts.find((d) => d.tracker === "period");
  if (per && !per.source.startsWith("no ")) {
    const after = drafts[drafts.indexOf(per) + 1];
    const cramps = drafts.filter((d) => d.tracker === "pain" && !d.values.location && !d.hint && (JSON.stringify(d.values.character) === '["cramping"]' || (d === after && !d.values.character)));
    for (const c of cramps) {
      if (per.values.pain === undefined && c.values.severity !== undefined) per.values.pain = c.values.severity;
      drafts = drafts.filter((d) => d !== c);
    }
  }
  // "Diarrhoea, went to the toilet five times": the trip to the toilet is the entry, and its type is known.
  const runs = drafts.find((d) => d.tracker === "symptom" && String(d.values.symptoms) === "diarrhoea" && d.values.severity === undefined);
  const trip = drafts.find((d) => d.tracker === "bowel" && d.values.bristol === undefined);
  if (runs && trip) {
    trip.values.bristol = 7;
    drafts = drafts.filter((d) => d !== runs);
  }
  // Bed and getting up said separately still give the hours.
  for (const d of drafts) {
    if (d.tracker !== "sleep" || d.values.hours !== undefined || !d.values.bedtime || !d.values.waketime) continue;
    const min = (v: FieldValue) => Number(String(v).slice(0, 2)) * 60 + Number(String(v).slice(3));
    d.values.hours = Math.round((((min(d.values.waketime) - min(d.values.bedtime) + 1440) % 1440) / 60) * 2) / 2;
  }
  // One meal named for the whole utterance ("toast and a coffee for breakfast") covers the food in it.
  // "bloated after lunch" says when, not what this food was.
  const meals = new Set(drafts.flatMap((d) => MEALS.filter(([re]) => re.test(d.source.replace(/\b(?:after|before|until|till|since) (?:my )?(?:breakfast|lunch|dinner|supper)\b/g, ""))).map(([, m]) => m)));
  if (meals.size === 1 && drafts.length <= 4) for (const d of drafts) if (d.tracker === "food" && !d.values.meal) d.values.meal = [...meals][0];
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

const DONT_KNOW = /^(?:i )?(?:(?:really )?(?:don't|can't) (?:know|remember|recall)|not sure|no idea|dunno|no clue|pass|skip)\b/;
const YES = /^(?:yes|yeah|yep|yup|yea|correct|right|that's right|that is right|exactly|sure|ok|okay|please)\b/;
const NO = /^(?:no|nope|nah|not)\b/;

const SINGLE_WORDS: Record<string, [RegExp, string][]> = {
  "food.meal": [...MEALS, [/^(?:my |it was )*tea\b/, "dinner"]],
  "period.flow": [[/\bspotting\b/, "spotting"], [/\bflooding\b/, "flooding"], [/\bheavy\b/, "heavy"], [/\bmedium|moderate|normal\b/, "medium"], [/\blight\b/, "light"], [/\bnone|no bleeding\b/, "none"]],
  "appointment.kind": APPT_PLACE,
  "bladder.kind": [[/\bleak|accident\b/, "leak"], [/\bwee|pee|urinat\w*\b/, "wee"], [/\bdrink\b/, "drink"]],
  "drink.type": DRINK_TYPES.map((d) => [new RegExp(`\\b(?:${d.re})\\b`), d.type] as [RegExp, string]),
};

/** Fold an answer to one question into the draft. Returns the draft unchanged if the answer didn't help. */
export function answerQuestion(d: Draft, field: string, answer: string): Draft {
  const raw = answer.trim();
  const t = settle(normalise(tidy(raw)));
  if (DONT_KNOW.test(t)) return d;
  const guess = d.hint?.suggestField;
  if (guess && (field === guess || field === "confirm")) {
    const { suggestValue } = d.hint!;
    const rest = Object.fromEntries(Object.entries(d.hint!).filter(([k]) => !k.startsWith("suggest")));
    const settled = (values: Record<string, FieldValue>, extra: Record<string, string> = {}): Draft => {
      const hint = { ...rest, ...extra };
      return { id: d.id, tracker: d.tracker, source: d.source, ...(d.at ? { at: d.at } : {}), ...(d.allDay ? { allDay: true } : {}), ...(d.for ? { for: d.for } : {}), ...(d.doseFrom && values.dose ? { doseFrom: d.doseFrom } : {}), values, ...(Object.keys(hint).length ? { hint } : {}) };
    };
    if (YES.test(t)) return settled(field === "confirm" ? d.values : { ...d.values, [field]: field === "symptoms" ? suggestValue!.split(",") : suggestValue! });
    if (NO.test(t) && field === "confirm") return settled(d.values, { rejected: "1" });
    // A dose worked out for the wrong medicine goes with it.
    if (NO.test(t)) return settled(d.doseFrom ? without(d.values, "dose") : d.values);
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
      // "not great" and "not too bad" mean the opposite of the word in them.
      const flipped: number | undefined = /\bnot (?:a |very |that |so |too |really |all that )*(?:great|good|well|brilliant)\b/.test(t) ? (positive ? 4 : 5) : /\bnot (?:very |that |so |too |really |all that )*(?:bad|terrible|awful|painful)\b/.test(t) ? (positive ? 5 : 3) : positive && /\bnot (?:much|a lot)\b/.test(t) ? 3 : undefined;
      value = n && Number(n[1]) <= 10 ? Number(n[1]) : (flipped ?? (/^none\b/.test(t) ? 0 : wordScore(t, positive ? POSITIVE_WORDS : SEVERITY_WORDS)));
      break;
    }
    case "number": {
      // "from 11 to 7" answers how long you slept.
      const night = f.unit === "hours" && d.tracker === "sleep" ? enrich(sleep(`slept ${t}`).map((p) => ({ ...p, id: "", source: t })))[0]?.values.hours : undefined;
      if (/\b(?:from|to|till|until)\b/.test(t) && night !== undefined) {
        value = night;
        break;
      }
      const mins = durationsMin(t.replace(/\b(\d+) or \d+ (?=hours?|minutes?|mins?|hrs?)/g, "$1 "));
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
      if (d.tracker === "medication" && field === "name") {
        // "it was ibuprofen", "metformin 500mg": the medicine, and the dose if it was said.
        const med = medicines(`took ${t.replace(/^(?:it was|it's|just|my|the|some)\s+/, "")}`, { now: new Date(), time: null });
        if (med.length === 1 && med[0].values.name && t.split(" ").length <= 6) {
          const said = d.values.dose && !d.doseFrom;
          const base: Draft = said ? d : { ...d, values: without(d.values, "dose"), doseFrom: med[0].doseFrom };
          return answered({ name: med[0].values.name, ...(med[0].values.dose && !said ? { dose: med[0].values.dose } : {}), ...(med[0].values.kind && !d.values.kind ? { kind: med[0].values.kind } : {}) }, base);
        }
      }
      break;
    default:
      value = undefined;
  }
  if (isEmpty(value)) return d;
  return answered({ [field]: value });

  function answered(filled: Record<string, FieldValue>, from: Draft = d): Draft {
  const { hint, ...rest } = from;
  // Answering the question in your own words settles any guess made for that field.
  const kept = hint && field !== "location" ? Object.fromEntries(Object.entries(hint).filter(([k]) => !(field === hint.suggestField && k.startsWith("suggest")))) : undefined;
  return { ...rest, ...(kept && Object.keys(kept).length ? { hint: kept } : {}), values: { ...from.values, ...filled } };
  }
}

/** The first thing still worth asking, across all drafts. Several drafts missing the same thing are asked once. */
export function nextQuestion(drafts: Draft[]): { draft: Draft; question: Question } | null {
  for (const d of drafts) {
    const q = questionsFor(d)[0];
    if (q) return { draft: d, question: q };
  }
  return null;
}

/** Put a tapped answer into every draft that is missing the same thing. */
export function fillAll(drafts: Draft[], target: Draft, field: string, value: FieldValue): Draft[] {
  return link(drafts.map((d) => {
    if (d.id !== target.id && !(d.tracker === target.tracker && isEmpty(d.values[field]) && !d.hint && questionsFor(d).some((q) => q.field === field))) return d;
    const { hint, ...rest } = d;
    // A tapped answer settles any guess or half-known side for that field.
    const kept = Object.fromEntries(Object.entries(hint ?? {}).filter(([k]) => !(hint?.suggestField === field && k.startsWith("suggest")) && !(field === "location" && k === "region")));
    return { ...rest, ...(Object.keys(kept).length ? { hint: kept } : {}), values: { ...d.values, [field]: value } };
  }));
}

/** Apply an answer to every draft that is missing the same thing (two naps, one length). */
export function answerAll(drafts: Draft[], target: Draft, field: string, answer: string): Draft[] {
  const after = drafts.map((d) => (d.id === target.id || (d.tracker === target.tracker && isEmpty(d.values[field]) && questionsFor(d).some((q) => q.field === field)) ? answerQuestion(d, field, answer) : d));
  // Knowing the medicine, or where it hurts, can settle what it was for.
  return after.some((d, i) => d !== drafts[i]) ? link(after) : drafts;
}
