/**
 * Plain rule-based number, duration and score parsing for the voice
 * logger. No models and no network: regular expressions and word lists only.
 */

import { nlp, type Doc } from "./nlp";
import { NUMBER_WORDS } from "./lexicon";

/**
 * Number words to digits ("twenty five" to 25, "six and a half" to 6.5, "a hundred" to
 * 100), using compromise. "five out of ten" is a score, not a fraction, so it is left
 * for the digit pass below; ordinals ("second") stay words.
 */
function wordsToDigits(s: string): string {
  s = s.replace(/\b(\w+) out of (\w+)\b/g, (_m, a: string, b: string) => `${digit(a)} out of ${digit(b)}`);
  const doc = nlp(s);
  // The tagger reads "a five" after "head" as a noun; the words themselves are never anything else.
  doc.match(`(${NUMBER_WORDS})`).unTag("Noun").tag("Cardinal").tag("TextValue");
  doc.numbers().forEach((n) => {
    if (n.has("#Ordinal") || /\bof\b/.test(n.text())) return;
    (n as ReturnType<Doc["numbers"]>).toNumber();
  });
  return doc.text();
}

/** The one-word numbers inside "x out of y", which compromise would otherwise read as a fraction. */
function digit(word: string): string {
  const n = nlp(word).numbers();
  const v = n.get();
  return n.found ? String(Array.isArray(v) ? v[0] : v) : word;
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
  s = s.replace(/\bhalf an hour\b|\bhalf hour\b|\ba half hour\b/g, "0.5 hours");
  s = s.replace(/\bhalf an? (litre|liter|pint|hour)s?\b/g, "0.5 $1s");
  s = s.replace(/\ban hour and a half\b/g, "1.5 hours").replace(/\ban hour\b/g, "1 hour");
  s = s.replace(/\ba couple of\b|\ba couple\b/g, "2");
  s = s.replace(/\bthree times\b/g, "3 times").replace(/\btwice\b/g, "2 times").replace(/\bthrice\b/g, "3 times");
  s = wordsToDigits(s);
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

export const ALL_DAY = /\b(?:all day|throughout the day|during the day|over the day|in total today|altogether|so far today|today in total|for the day|in the whole day|the whole day)\b/;
