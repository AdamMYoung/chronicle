/**
 * Speech recognition mangles unusual words: "ibuprophen", "coco damol", "nap rocks in",
 * "parasetamol", "migrane". This pass finds words and short runs of words that matched
 * nothing but sound like a medicine or symptom in the lexicon, using fuse.js for the
 * fuzzy comparison. It only ever suggests: parse.ts turns a suggestion into a question
 * ("Did you mean naproxen?"), never into a value the walker did not confirm.
 */
import Fuse from "fuse.js/basic";
import { DRINK_TYPES, DRUGS, FOOD_WORDS, HEADACHE_WORDS, SYMPTOM_TERMS, plural } from "./lexicon";

export type FuzzyKind = "drug" | "symptom" | "headache";
export interface FuzzyHit {
  kind: FuzzyKind;
  /** The words as spoken, to be replaced by `word` when the clause is read again. */
  spoken: string;
  /** The lexicon word it sounds like. */
  word: string;
  /** Which DRUGS entry or symptom id. */
  ref: number | string;
  /** fuse.js score: 0 is identical, 1 is nothing alike. */
  score: number;
}

/** A rough phonetic key, so spellings that sound alike compare close: "ph" is "f", "x" is "ks", "c" is "k". */
export function fold(word: string) {
  return word
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .replace(/ph/g, "f")
    .replace(/x/g, "ks")
    .replace(/[ck]+/g, "k")
    .replace(/z/g, "s")
    .replace(/(.)\1+/g, "$1");
}

/** Fuse scores run from 0 (identical) to 1. Lower is stricter; the slip count in `plausible` does most of the work. */
export const THRESHOLD = { drug: 0.34, symptom: 0.34, headache: 0.34 } as const;
const MAX_WORDS = { drug: 3, symptom: 1, headache: 1 } as const;
const MIN_LETTERS = 5;

interface Entry {
  kind: FuzzyKind;
  word: string;
  folded: string;
  ref: number | string;
}

let indexes: Record<FuzzyKind, Fuse<Entry>> | undefined;

function build() {
  const entries: Record<FuzzyKind, Entry[]> = { drug: [], symptom: [], headache: [] };
  const add = (kind: FuzzyKind, word: string, ref: number | string) => {
    const folded = fold(word);
    if (folded.length >= MIN_LETTERS) entries[kind].push({ kind, word, folded, ref });
  };
  DRUGS.forEach((d, i) => d.words.forEach((w) => add("drug", w, i)));
  for (const s of SYMPTOM_TERMS) {
    for (const w of [...s.say.filter((x) => /^[a-z]+$/.test(x)), ...(s.forms ?? [])]) add("symptom", w, s.id);
  }
  for (const w of HEADACHE_WORDS) add("headache", w, w);
  const make = (list: Entry[]) => new Fuse(list, { keys: ["folded"], includeScore: true, threshold: 0.4, ignoreLocation: true });
  return { drug: make(entries.drug), symptom: make(entries.symptom), headache: make(entries.headache) };
}

/** Every word the parser already knows, from any lexicon, as spoken. A run containing one of these is not a mishearing. */
const KNOWN = new Set<string>();
for (const w of [
  ...DRUGS.flatMap((d) => d.words),
  ...SYMPTOM_TERMS.flatMap((s) => [...s.say, ...(s.forms ?? [])]),
  ...HEADACHE_WORDS,
  ...DRINK_TYPES.flatMap((d) => d.words),
  ...FOOD_WORDS,
]) {
  KNOWN.add(w);
  KNOWN.add(plural(w));
  for (const part of w.split(" ")) KNOWN.add(part);
}

/** Edit distance between two short words. */
function distance(a: string, b: string) {
  let before: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Two letters swapped ("headcahe") is one slip, not two.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = prev;
    prev = row;
  }
  return prev[b.length];
}

/** Fuse finds look-alikes; these checks keep only ones a speech recogniser could really produce. */
function plausible(q: string, key: string) {
  if (q[0] !== key[0] || Math.abs(q.length - key.length) > 2) return false;
  return distance(q, key) <= (key.length <= 7 ? 1 : 2);
}

/**
 * Walk the words left to right; at each one take the best match from a run of one to three words
 * (drugs) or the word alone (symptoms, headaches), and carry on after it. Words the parser already
 * knows never start a guess.
 */
export function fuzzyHits(text: string): FuzzyHit[] {
  indexes ??= build();
  const tokens = text.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const hits: FuzzyHit[] = [];
  for (let i = 0; i < tokens.length; ) {
    let best: (FuzzyHit & { len: number }) | undefined;
    for (const kind of ["drug", "symptom", "headache"] as const) {
      for (let n = 1; n <= MAX_WORDS[kind] && i + n <= tokens.length; n++) {
        const run = tokens.slice(i, i + n);
        const spoken = run.join(" ");
        const q = fold(spoken);
        if (q.length < MIN_LETTERS || KNOWN.has(spoken) || run.some((w) => KNOWN.has(w))) continue;
        for (const r of indexes[kind].search(q, { limit: 3 })) {
          const score = r.score ?? 1;
          if (score > THRESHOLD[kind] || !plausible(q, r.item.folded)) continue;
          if (!best || score < best.score) best = { kind, spoken, word: r.item.word, ref: r.item.ref, score, len: n };
          break;
        }
      }
    }
    if (best) {
      hits.push({ kind: best.kind, spoken: best.spoken, word: best.word, ref: best.ref, score: best.score });
      i += best.len;
    } else i++;
  }
  return hits;
}
