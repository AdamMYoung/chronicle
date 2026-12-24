/**
 * compromise, set up for the voice logger: a rule-based English tagger that
 * runs on the device (no model, no network). Chronicle's word lists are
 * registered as tags, so the lexicon stays plain data in lexicon.ts and the
 * extractors ask for `#DrinkCoffee` rather than a regular expression.
 */
import nlp from "compromise";
import { DRINK_CONTAINERS, DRINK_TYPES, DRUGS, FOOD_WORDS, NEGATORS, VOLUME_UNITS, plural } from "./lexicon";

export const drinkTag = (type: string) => `Drink${type[0].toUpperCase()}${type.slice(1)}`;

export const drugTag = (i: number) => `Drug${i}`;

const words: Record<string, string> = {};
const tags: Record<string, { isA: string }> = { Drink: { isA: "Noun" }, DrinkContainer: { isA: "Noun" } };
for (const d of DRINK_TYPES) {
  tags[drinkTag(d.type)] = { isA: "Drink" };
  for (const w of d.words) {
    words[w] = drinkTag(d.type);
    words[plural(w)] = drinkTag(d.type);
  }
}
tags.Food = { isA: "Noun" };
for (const w of FOOD_WORDS) {
  words[w] = "Food";
  words[plural(w)] = "Food";
}
tags.Drug = { isA: "Noun" };
DRUGS.forEach((d, i) => {
  tags[drugTag(i)] = { isA: "Drug" };
  for (const w of d.words) {
    words[w] = drugTag(i);
    words[plural(w)] = drugTag(i);
  }
});
for (const w of [...Object.keys(DRINK_CONTAINERS), ...Object.keys(VOLUME_UNITS)]) words[w] = "DrinkContainer";
nlp.plugin({ tags, words });

const NEGATOR_RE = new RegExp(`^(?:${NEGATORS.join("|")})$`);

/**
 * Is a match said in the negative? True when a negator ("no", "without", "cut out")
 * or any contraction compromise expands to "not" (didn't, haven't, don't, can't...)
 * comes within the three words before it.
 */
export function negatedBefore(doc: Pick<Doc, "docs">, match: Pick<Doc, "docs">, window = 3): boolean {
  const terms = doc.docs.flat();
  const first = match.docs[0]?.[0];
  const at = first ? terms.findIndex((t) => t.id === first.id) : -1;
  if (at < 0) return false;
  const before = terms.slice(Math.max(0, at - window), at);
  return before.some((t, i) => t.tags?.has("Negative") || NEGATOR_RE.test(t.normal) || (i > 0 && NEGATOR_RE.test(`${before[i - 1].normal} ${t.normal}`)));
}

/** A compromise match for any form of these verbs: `({take}|{have})` matches on the root. */
export const verbs = (roots: string[]) => `(${roots.map((r) => `{${r}}`).join("|")})`;

const cache = new Map<string, Doc>();
/** A parsed clause, with verb roots computed. The same clause is looked at by many extractors, so it is parsed once. */
export function parsed(text: string): Doc {
  let doc = cache.get(text);
  if (!doc) {
    doc = nlp(text);
    doc.compute("root");
    if (cache.size > 200) cache.clear();
    cache.set(text, doc);
  }
  return doc;
}

/** Does the text have any form of one of these verbs? */
export const hasVerb = (text: string, roots: string[]) => parsed(text).has(verbs(roots));

export { nlp };
export type Doc = ReturnType<typeof nlp>;
