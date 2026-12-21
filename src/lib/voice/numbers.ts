/**
 * Plain rule-based number, duration, score and time parsing for the voice
 * logger. No models and no network: regular expressions and word lists only.
 */

const UNITS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

const WORD = Object.keys(UNITS).join("|");
const TENS_WORD = Object.keys(TENS).join("|");
const NUMBER_WORDS = new RegExp(`\\b(?:(${TENS_WORD})(?:[\\s-](${WORD}))?|(${WORD}))\\b`, "g");

/**
 * Lower-case the speech and turn it into something regular expressions can
 * work with: number words become digits, "an hour and a half" becomes
 * "1.5 hours", "twice" becomes "2 times", and so on.
 */
export function normalise(input: string): string {
  let s = ` ${input.toLowerCase()} `;
  s = s.replace(/[’‘]/g, "'").replace(/\ba\.m\.?/g, "am").replace(/\bp\.m\.?/g, "pm");
  s = s.replace(/\bo'clock\b/g, "oclock").replace(/\bpins and needles\b/g, "pinsandneedles");
  // Fractions of an hour, a litre, and so on.
  s = s.replace(/\ba quarter of an hour\b/g, "0.25 hours").replace(/\bquarter of an hour\b/g, "0.25 hours");
  s = s.replace(/\bhalf an hour\b|\bhalf hour\b|\ba half hour\b/g, "0.5 hours");
  s = s.replace(/\bhalf an? (litre|liter|pint|hour)s?\b/g, "0.5 $1s");
  s = s.replace(/\ban hour and a half\b/g, "1.5 hours").replace(/\ban hour\b/g, "1 hour");
  s = s.replace(/\ba couple of\b|\ba couple\b/g, "2");
  s = s.replace(/\bthree times\b/g, "3 times").replace(/\btwice\b/g, "2 times").replace(/\bthrice\b/g, "3 times");
  s = s.replace(NUMBER_WORDS, (_m, tens, unit, single) => String(tens ? TENS[tens] + (unit ? UNITS[unit] : 0) : UNITS[single]));
  s = s.replace(/(\d+(?:\.\d+)?) and a half\b/g, (_m, n) => String(Number(n) + 0.5));
  // "20 and 45 minutes" means two lengths.
  s = s.replace(/\b(\d+) and (\d+) (minutes?|mins?|hours?|hrs?)\b/g, "$1 $3, $2 $3");
  return s.replace(/\s+/g, " ").trim();
}

/** Every length of time mentioned, in minutes, in the order spoken. */
export function durationsMin(text: string): number[] {
  const out: number[] = [];
  const re = /(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b(?:\s*(?:and\s*)?(\d+)\s*(?:minutes?|mins?)\b)?|(\d+(?:\.\d+)?)\s*(?:minutes?|mins?)\b/g;
  for (const m of text.matchAll(re)) {
    if (m[3] !== undefined) out.push(Math.round(Number(m[3])));
    else out.push(Math.round(Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0)));
  }
  return out;
}

const NOT_A_SCORE =
  "hours?|hrs?|h\\b|mins?|minutes?|am\\b|pm\\b|oclock|times?|mg|mcg|ml|l\\b|litres?|liters?|cups?|glass|glasses|mugs?|cans?|pints?|bottles?|:|%|years?|days?|weeks?|naps?|drinks?|coffees|teas|waters|units?|bpm";

/**
 * A 0 to 10 score said aloud: "7 out of 10", "about a 7", "a 3", "pain 6".
 * Returns the first one found, or undefined.
 */
export function findScore(text: string): number | undefined {
  const outOf = text.match(/(\d{1,2}(?:\.\d)?)\s*(?:\/|out of)\s*10\b/);
  if (outOf) return clampScore(Number(outOf[1]));
  const lead = new RegExp(
    `\\b(?:about|around|roughly|maybe|probably|like|of|was|is|were|are|rated|rate|rating|score|scored|to|at a|at an|a|an)\\s+(?:a\\s+|an\\s+)?(\\d{1,2})\\b(?!\\s*(?:${NOT_A_SCORE}))`,
  );
  const m = text.match(lead);
  if (m) return clampScore(Number(m[1]));
  return undefined;
}

/** A score written next to a keyword: "energy 3", "mood about a 5", "pain: 6". */
export function scoreAfter(text: string, keyword: RegExp): number | undefined {
  const m = new RegExp(`(?:${keyword.source})\\W+(?:(?:was|is|about|around|roughly|maybe|like|of|at|a|an|rated|rate|score|scored|to|only|just|really|very)\\W+){0,3}(\\d{1,2})\\b(?!\\s*(?:${NOT_A_SCORE}))`).exec(text);
  return m ? clampScore(Number(m[1])) : undefined;
}

function clampScore(n: number) {
  return n >= 0 && n <= 10 ? n : undefined;
}

/** Words people use instead of a number. Checked from the strongest to the mildest. */
export function wordScore(text: string, scale: [RegExp, number][]): number | undefined {
  for (const [re, n] of scale) if (re.test(text)) return n;
  return undefined;
}

/* ---------- Times ---------- */

export interface TimeHit {
  /** What was said, so a phrase is only counted once. */
  phrase: string;
  at: Date;
}

const PERIODS: [RegExp, number, number][] = [
  [/\bat breakfast\b|\bfor breakfast\b|\bbreakfast time\b/, 8, 0],
  [/\bthis morning\b|\bin the morning\b|\bearlier this morning\b/, 9, 0],
  [/\bat lunch(?:time)?\b|\bfor lunch\b|\bover lunch\b/, 12, 30],
  [/\bthis afternoon\b|\bin the afternoon\b/, 15, 0],
  [/\bthis evening\b|\bin the evening\b|\bat dinner(?:time)?\b|\bfor dinner\b|\bfor tea\b/, 19, 0],
  [/\btonight\b|\blast night\b|\bat night\b/, 22, 0],
];

function atTime(base: Date, h: number, min: number, dayShift = 0) {
  const d = new Date(base);
  d.setDate(d.getDate() + dayShift);
  d.setHours(h, min, 0, 0);
  return d;
}

/** "at 7am", "at 7:30 pm", "half past 8", "quarter to nine". */
export function clockTime(text: string, now: Date, hint?: "am" | "pm"): { h: number; min: number; phrase: string } | null {
  const first = text.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (first) {
    const m = first;
    let h = Number(m[1]) % 12;
    if (m[3] === "pm") h += 12;
    return { h, min: m[2] ? Number(m[2]) : 0, phrase: m[0].trim() };
  }
  const colon = text.match(/\b(?:at\s+)?(\d{1,2}):(\d{2})\b/);
  if (colon && Number(colon[1]) < 24 && Number(colon[2]) < 60) return { h: Number(colon[1]), min: Number(colon[2]), phrase: colon[0].trim() };
  const frac = text.match(/\b(?:at\s+)?(half past|quarter past|quarter to)\s+(\d{1,2})\b/);
  if (frac) {
    const m = frac;
    const base = Number(m[2]);
    const [h, min] = m[1] === "half past" ? [base, 30] : m[1] === "quarter past" ? [base, 15] : [base - 1, 45];
    return resolveBareHour(h, min, now, hint, m[0].trim());
  }
  const oclock = text.match(/\bat\s+(\d{1,2})\s*(?:oclock)?\b(?!\s*(?:\/|out of|hours?|mins?|minutes?|times|%))/);
  if (oclock && /\bat\s+\d{1,2}\s*oclock\b/.test(text)) return resolveBareHour(Number(oclock[1]), 0, now, hint, oclock[0].trim());
  return null;
}

/** "at 7" with no am or pm: the most recent 7 that isn't in the future. */
function resolveBareHour(h: number, min: number, now: Date, hint: "am" | "pm" | undefined, phrase: string) {
  if (h > 12) return { h, min, phrase };
  const candidates = hint === "pm" ? [(h % 12) + 12] : hint === "am" ? [h % 12] : [h % 12, (h % 12) + 12];
  const past = candidates.filter((c) => c * 60 + min <= now.getHours() * 60 + now.getMinutes());
  return { h: past.length ? Math.max(...past) : Math.min(...candidates), min, phrase };
}

/** The moment something is said to have happened, or null if no time was mentioned. */
export function findTime(text: string, now: Date, opts: { periods?: boolean } = {}): TimeHit | null {
  const periods = opts.periods !== false;
  const m = text.match(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|minutes?|mins?)\s+ago\b/);
  if (m) {
    const ms = Number(m[1]) * (m[2].startsWith("h") ? 3_600_000 : 60_000);
    return { phrase: m[0], at: new Date(now.getTime() - ms) };
  }
  const dayShift = /\byesterday\b/.test(text) ? -1 : 0;
  const hint = /\b(?:evening|tonight|night|afternoon)\b/.test(text) ? "pm" : /\bmorning\b/.test(text) ? "am" : undefined;
  const clock = clockTime(text, now, hint);
  if (clock) {
    let at = atTime(now, clock.h, clock.min, dayShift);
    if (at > now && !dayShift) at = atTime(now, clock.h, clock.min, -1);
    return { phrase: clock.phrase, at };
  }
  if (periods) {
    for (const [re, h, min] of PERIODS) {
      const p = text.match(re);
      if (p) {
        let at = atTime(now, h, min, dayShift);
        if (at > now) at = dayShift ? at : now;
        return { phrase: p[0], at };
      }
    }
  }
  if (dayShift) return { phrase: "yesterday", at: atTime(now, 12, 0, -1) };
  return null;
}

export const ALL_DAY = /\b(?:all day|throughout the day|during the day|over the day|in total today|altogether|so far today|today in total|for the day|in the whole day|the whole day)\b/;
