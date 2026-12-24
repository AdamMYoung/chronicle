/**
 * Which painkillers were taken on which days. People log them in two places:
 * inside a headache entry, and in the medicines diary. Doctors count days with
 * any painkiller, whatever it was for, so both are used and a day counts once.
 */
import type { Entry } from "@/lib/db";
import { arr } from "./stats";

export type PainkillerClass = "simple" | "triptan" | "combination" | "opioid";

/** UK names, lower case. Checked in this order: "co-codamol" must not be read as codeine or paracetamol. */
const NAMES: [PainkillerClass, RegExp][] = [
  ["combination", /\b(co-?\s?(codamol|dydramol|codaprin)|solpadeine|syndol|migraleve|nurofen plus|paramol|solpadol|zapain|tramacet|codis|anadin extra|panadol extra|paracetamol (and|with|\+|&) (codeine|caffeine|ibuprofen)|ibuprofen (and|with|\+|&) codeine)\b/],
  ["triptan", /\b(\w*triptan|imigran|zomig|maxalt|relpax|naramig|almogran|frovan|migard)\b/],
  ["opioid", /\b(codeine|dihydrocodeine|df118|tramadol|zydol|morphine|oramorph|mst|oxycodone|oxynorm|oxycontin|longtec|shortec|buprenorphine|butrans|butec|fentanyl|tapentadol|palexia|hydromorphone|meptazinol|pethidine|methadone)\b/],
  ["simple", /\b(paracetamol|panadol|calpol|ibuprofen|nurofen|brufen|aspirin|disprin|anadin|naproxen|naprosyn|feminax|diclofenac|voltarol|mefenamic|ponstan|celecoxib|etoricoxib|arcoxia|indomet(h)?acin|meloxicam|ketoprofen|flurbiprofen|nabumetone|etodolac)\b/],
];

/** Rubbed on rather than swallowed, so not part of the count. */
const ON_SKIN = /\b(gel|cream|spray|rub|ointment)\b/;
/** The small daily aspirin people take for their heart, not for pain. */
const HEART_ASPIRIN = /\baspirin\b.*\b75\s?mg\b/;

export function painkillerClass(name: string, dose = ""): PainkillerClass | null {
  const text = `${name} ${dose}`.toLowerCase();
  if (ON_SKIN.test(text) || HEART_ASPIRIN.test(text)) return null;
  return NAMES.find(([, re]) => re.test(text))?.[0] ?? null;
}

const CLASSES = new Set<string>(["simple", "triptan", "combination", "opioid"]);

/** The painkiller classes recorded in one entry. */
export function painkillersIn(e: Entry): PainkillerClass[] {
  if (e.type === "headache") return arr(e.values.medClass).filter((c): c is PainkillerClass => CLASSES.has(c));
  if (e.type !== "medication" || e.values.reason === "stopped") return [];
  const c = painkillerClass(String(e.values.name ?? ""), String(e.values.dose ?? ""));
  return c ? [c] : [];
}

/** The days each class was taken, and the days any of them was. */
export function painkillerDays(entries: Entry[]) {
  const out = { any: new Set<string>(), simple: new Set<string>(), strong: new Set<string>() };
  for (const e of entries) {
    for (const c of painkillersIn(e)) {
      out.any.add(e.day);
      out[c === "simple" ? "simple" : "strong"].add(e.day);
    }
  }
  return out;
}
