/**
 * Plain rule-based number, duration and score parsing for the voice
 * logger. No models and no network: regular expressions and word lists only.
 */

import { NUMBER_WORDS } from "./lexicon";

const UNITS: Record<string, number> = Object.fromEntries(NUMBER_WORDS.split("|").slice(0, 20).map((w, i) => [w, i]));
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/** "the left one", "a bad one": the word stands for a thing, not the number. */
const NOT_ONE = /^(?:left|right|that|this|the|which|each|another|bad|good|rough|awful|terrible|okay|ok|big|small|last|first|other|no|any|every|same)$/;

/**
 * Number words to digits: "twenty five" to 25, "a hundred and fifty" to 150. Run-on speech puts
 * numbers side by side ("about a six two coffees"), so only words that belong together are joined.
 */
function wordsToDigits(s: string): string {
  const words = s.trim().split(/\s+/);
  const out: string[] = [];
  for (let i = 0; i < words.length; ) {
    const m = words[i].match(/^([a-z]+)(?:-([a-z]+))?([^a-z]*)$/);
    const first = m?.[1] ?? "";
    const isHundred = (k: number) => /^hundred\b/.test(words[k] ?? "");
    if ((first === "a" || first in UNITS) && isHundred(i + 1)) {
      let n = 100 * (first === "a" ? 1 : UNITS[first]);
      let k = i + 1;
      const next = words[k + 1] === "and" ? k + 2 : k + 1;
      const tail = (words[next] ?? "").replace(/[^a-z]/g, "");
      let end = words[k].replace(/^hundred/, "");
      if (!end && (tail in TENS || (words[k + 1] === "and" && tail in UNITS))) {
        n += TENS[tail] ?? UNITS[tail];
        k = next;
        end = words[k].slice(tail.length);
      }
      out.push(`${n}${end}`);
      i = k + 1;
      continue;
    }
    if (m && first in TENS && !(m[2] && !(m[2] in UNITS))) {
      const unit = m[2] ?? (m[3] ? "" : (words[i + 1] ?? "").match(/^([a-z]+)/)?.[1] ?? "");
      if (unit in UNITS && UNITS[unit] > 0 && UNITS[unit] < 10) {
        out.push(`${TENS[first] + UNITS[unit]}${m[2] ? m[3] : words[i + 1].slice(unit.length)}`);
        i += m[2] ? 1 : 2;
      } else {
        out.push(`${TENS[first]}${m[3]}`);
        i++;
      }
      continue;
    }
    if (m && !m[2] && first in UNITS && !(first === "one" && NOT_ONE.test(out.at(-1) ?? "")) && !(first === "one" && words[i + 1] === "of")) out.push(`${UNITS[first]}${m[3]}`);
    else out.push(words[i]);
    i++;
  }
  return out.join(" ");
}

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
  s = s.replace(/\ba? ?half (?:an )?(hour|litre|pint) (?=nap|sleep|kip)/g, "0.5 $1s ");
  s = s.replace(/\bhalf an hour\b|\bhalf hour\b|\ba half hour\b/g, "0.5 hours");
  s = s.replace(/\bhalf an? (litre|liter|pint|hour)s?\b/g, "0.5 $1s");
  s = s.replace(/\ban hour and a half\b/g, "1.5 hours").replace(/\b(?:an|one) hour\b/g, "1 hour").replace(/\ba (litre|pint) and a half\b/g, "1.5 $1s");
  s = s.replace(/\ba couple of\b|\ba couple\b/g, "2");
  s = s.replace(/\bthree times\b/g, "3 times").replace(/\btwice\b/g, "2 times").replace(/\bthrice\b/g, "3 times").replace(/\b(two|three|four|five|six) time\b/g, "$1 times").replace(/\banother hour\b/g, "1 hour");
  s = wordsToDigits(s);
  s = s.replace(/(\d+(?:\.\d+)?) and (?:a )?half\b/g, (_m, n) => String(Number(n) + 0.5));
  s = s.replace(/\b(\d+) (litres?|pints?|hours?) and a half\b/g, (_m, n, u) => `${Number(n) + 0.5} ${u}`);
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
  "hours?|hrs?|h\\b|mins?|minutes?|am\\b|pm\\b|oclock|times?|mg|mcg|ml|l\\b|litres?|liters?|cups?|glass|glasses|mugs?|cans?|pints?|bottles?|:|%|years?|days?|weeks?|naps?|drinks?|coffees|teas|waters|units?|bpm|(?:big |small |large )?(?:glass|cup|mug|coffee|tea|water|can|pint|paracetamol|ibuprofen|tablet)|poos?|wees?|naps?|other";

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

export const ALL_DAY = /\b(?:all day|throughout the day|during the day|over the day|in total today|altogether|so far today|today in total|for the day|in the whole day|the whole day)\b/;
