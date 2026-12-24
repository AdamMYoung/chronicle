/**
 * When something happened, from what was said. chrono-node does the reading
 * ("2 hours ago", "yesterday at 9am", "at 8:30pm"); this file adds Chronicle's
 * own meanings on top, as a custom parser (the part-of-day words) and a custom
 * refiner (a bare hour like "half past 8" is the most recent one that isn't in
 * the future). Everything runs on the device: chrono-node is plain text parsing.
 */
import { GB, type Chrono, type ParsedResult, type Parser, type Refiner } from "chrono-node/en";

export interface TimeHit {
  /** What was said, so a phrase is only counted once. */
  phrase: string;
  at: Date;
}

/** Part-of-day words and the time Chronicle gives them. `bare` is only a time after "yesterday". */
const PERIODS: { re: string; h: number; min: number; shift?: number; bare?: string }[] = [
  { re: "at breakfast|for breakfast|breakfast time", h: 8, min: 0 },
  { re: "(?:earlier )?this morning|in the morning", h: 9, min: 0, bare: "morning" },
  { re: "at lunch(?:time)?|for lunch|over lunch", h: 12, min: 30 },
  { re: "this afternoon|in the afternoon", h: 15, min: 0, bare: "afternoon" },
  { re: "this evening|in the evening|at dinner(?:time)?|for dinner|for tea", h: 19, min: 0, bare: "evening" },
  { re: "last night", h: 22, min: 0, shift: -1 },
  { re: "tonight|at night", h: 22, min: 0, bare: "night" },
];
const PERIOD_RE = new RegExp(
  `\\b(?:(yesterday) )?(${PERIODS.map((p) => `(${p.re}${p.bare ? `|${p.bare}` : ""})`).join("|")})\\b(?!\\s+at\\s+\\d)`,
  "g",
);

const periodParser: Parser = {
  pattern: () => PERIOD_RE,
  extract(ctx, m) {
    const which = PERIODS.findIndex((_, i) => m[3 + i] !== undefined);
    const p = PERIODS[which];
    const yesterday = !!m[1];
    // "morning" on its own is not a time; "yesterday morning" is.
    if (m[3 + which] === p.bare && !yesterday) return null;
    const d = new Date(ctx.refDate);
    d.setDate(d.getDate() + (yesterday ? -1 : (p.shift ?? 0)));
    const c = ctx.createParsingComponents({ year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), hour: p.h, minute: p.min, meridiem: p.h < 12 ? 0 : 1 });
    return c.addTag(`chronicle/period${yesterday || p.shift ? "/day" : ""}`);
  },
};

/** "half past 8", "quarter to nine": the hour is left for the refiner to settle. */
const fractionParser: Parser = {
  pattern: () => /\b(?:at\s+)?(half past|quarter past|quarter to)\s+(\d{1,2})\b/g,
  extract(ctx, m) {
    const base = Number(m[2]);
    if (base > 24) return null;
    const [hour, minute] = m[1] === "half past" ? [base, 30] : m[1] === "quarter past" ? [base, 15] : [base - 1, 45];
    return ctx.createParsingComponents({ hour, minute }).addTag("chronicle/bare");
  },
};

const PERIOD_WORD = /\b(?:morning|afternoon|evening|tonight|night)\b/;

/** "at 7" with no am or pm: the most recent 7 that isn't in the future. */
function resolveBareHour(h: number, min: number, now: Date, hint: "am" | "pm" | undefined) {
  if (h > 12) return h;
  const candidates = hint === "pm" ? [(h % 12) + 12] : hint === "am" ? [h % 12] : [h % 12, (h % 12) + 12];
  const past = candidates.filter((c) => c * 60 + min <= now.getHours() * 60 + now.getMinutes());
  return past.length ? Math.max(...past) : Math.min(...candidates);
}

/**
 * A clock time with no am or pm only counts when it is plainly a time ("8 oclock",
 * "half past 8", "this morning at 7", "3:15"). A stray "at 7" is dropped, because it
 * is as likely to be "7 out of 10". The ones that stay are settled with resolveBareHour.
 */
const bareHourRefiner: Refiner = {
  refine(ctx, results) {
    return results.filter((r) => {
      const s = r.start;
      if (!s.isCertain("hour") || s.isCertain("meridiem") || /noon|midnight|ago\b|:/.test(r.text)) return true;
      const tagged = s.tags().has("chronicle/bare");
      const sure = tagged || /\boclock\b/.test(r.text) || PERIOD_WORD.test(r.text);
      if (!sure) return false;
      const hint = /\b(?:evening|tonight|night|afternoon)\b/.test(ctx.text) ? "pm" : /\bmorning\b/.test(ctx.text) ? "am" : undefined;
      s.assign("hour", resolveBareHour(s.get("hour")!, s.get("minute") ?? 0, ctx.refDate, hint));
      s.assign("meridiem", s.get("hour")! >= 12 ? 1 : 0);
      return true;
    });
  },
};

let chrono: Chrono | undefined;
function engine() {
  if (!chrono) {
    chrono = GB.clone();
    chrono.parsers.unshift(periodParser, fractionParser);
    chrono.refiners.push(bareHourRefiner);
  }
  return chrono;
}

const FUTURE = /\bin \d|tomorrow|\bnext\b|from now|\blater\b/;
const DAY_ONLY = /yesterday|\bdays? ago\b|\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b/;
const WEEKDAY = /\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b/;

function noon(d: Date, h = 12) {
  const x = new Date(d);
  x.setHours(h, 0, 0, 0);
  return x;
}

function toHit(r: ParsedResult, now: Date): TimeHit | null {
  const text = r.text;
  if (FUTURE.test(text)) return null;
  // "for 20 minutes" is how long it lasted, not when it was.
  if (/\b(?:seconds?|secs?|minutes?|mins?|hours?|hrs?)\b/.test(text) && !/\b(?:ago|earlier|before|back)\b/.test(text)) return null;
  const s = r.start;
  const tag = (r as unknown as { start: { tags(): Set<string> } }).start.tags();
  const explicitDay = /yesterday|\bdays? ago\b|\bday before\b|last night/.test(text) || WEEKDAY.test(text);
  if (tag.has("chronicle/period")) {
    // Part-of-day words never go into the future: "this evening" at 3pm is now.
    const at = s.date();
    return { phrase: text, at: at > now ? now : at };
  }
  if (tag.has("chronicle/period/day")) return { phrase: text, at: s.date() };
  if (s.isCertain("hour")) {
    let at = s.date();
    if (WEEKDAY.test(text) && at > now) at.setDate(at.getDate() - 7);
    else if (at > now && !explicitDay) at = new Date(at.getTime() - 86_400_000);
    return { phrase: text, at };
  }
  // A day with no time ("yesterday", "2 days ago", "on monday") is that day at noon.
  if (DAY_ONLY.test(text)) {
    let at = noon(s.date());
    if (WEEKDAY.test(text) && at > now) at = noon(new Date(at.getTime() - 7 * 86_400_000));
    return { phrase: text, at };
  }
  return null;
}

/** Every time mentioned, in the order spoken. */
export function findTimes(text: string, now: Date): TimeHit[] {
  return engine()
    .parse(text, now, { forwardDate: false })
    .map((r) => toHit(r, now))
    .filter((h): h is TimeHit => h !== null);
}

/** The moment something is said to have happened, or null if no time was mentioned. */
export function findTime(text: string, now: Date): TimeHit | null {
  return findTimes(text, now)[0] ?? null;
}
