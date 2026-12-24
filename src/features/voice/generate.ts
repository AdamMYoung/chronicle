/**
 * Thousands of made-up brain dumps, for `npm run voice:eval` and the tests.
 *
 * Each one strings together two to seven things people say, each from a
 * different diary, the way speech recognition returns them (mostly with no
 * punctuation), then roughs them up: fillers, dropped apostrophes, text speak
 * and typing slips. What each piece means is known, so what the whole thing
 * should produce is known too. The same seed always makes the same cases.
 *
 * The TUNED pieces are fair game when changing the parser. The HELD_OUT ones
 * are not: they are different wording, only there to measure.
 */
import type { Case, Expected } from "./cases";
import { e } from "./cases";

type Piece = [say: string, ...expect: Expected[]];

export const TUNED_PIECES: Record<string, Piece[]> = {
  sleep: [
    ["slept 6 hours", e("sleep", { hours: 6 })],
    ["i only slept 4 hours", e("sleep", { hours: 4 })],
    ["got about 7 hours sleep", e("sleep", { hours: 7 })],
    ["slept badly about 5 hours", e("sleep", { hours: 5, quality: 3 })],
    ["slept eight hours and woke up twice", e("sleep", { hours: 8, wakings: 2 })],
    ["had six and a half hours sleep", e("sleep", { hours: 6.5 })],
    ["didn't sleep well maybe 3 hours", e("sleep", { hours: 3 })],
  ],
  nap: [
    ["had a nap for 40 minutes", e("nap", { minutes: 40 })],
    ["napped for an hour", e("nap", { minutes: 60 })],
    ["dozed off for 20 mins", e("nap", { minutes: 20 })],
    ["had a half hour nap", e("nap", { minutes: 30 })],
  ],
  headache: [
    ["i've got a headache about a 6", e("headache", { severity: 6 })],
    ["headache 7 out of 10", e("headache", { severity: 7 })],
    ["bad migraine an 8", e("headache", { severity: 8 })],
    ["my head is pounding about a 5", e("headache", { severity: 5 })],
    ["headache on the left side a 4", e("headache", { severity: 4, location: ["temple-l"] })],
  ],
  pain: [
    ["my left knee hurts about a 6", e("pain", { location: ["knee-l"], severity: 6 })],
    ["lower back pain 7 out of 10", e("pain", { location: ["lower-back"], severity: 7 })],
    ["my back's killing me it's an 8", e("pain", { location: ["lower-back"], severity: 8 })],
    ["both my hips are sore a 5", e("pain", { location: ["hip-l", "hip-r"], severity: 5 })],
    ["right shoulder is a 4", e("pain", { location: ["shoulder-r"], severity: 4 })],
    ["my hands are aching like a 6", e("pain", { location: ["hand-l", "hand-r"], severity: 6 })],
  ],
  energy: [
    ["energy is about a 3", e("energy", { energy: 3 })],
    ["energy 5 out of 10", e("energy", { energy: 5 })],
    ["i'm absolutely shattered", e("energy", { energy: 1 })],
    ["feeling really tired", e("energy", { energy: 2 })],
    ["my energy's a 4", e("energy", { energy: 4 })],
  ],
  mood: [
    ["mood is a 5", e("mood", { mood: 5 })],
    ["mood about a 7", e("mood", { mood: 7 })],
    ["feeling really low", e("mood", { mood: 2 })],
    ["i'm stressed about an 8", e("mood", { stress: 8 })],
    ["anxiety is a 6", e("mood", { anxiety: 6 })],
  ],
  medication: [
    ["took two paracetamol", e("medication", { name: "Paracetamol" })],
    ["took ibuprofen 400mg", e("medication", { name: "Ibuprofen", dose: "400mg" })],
    ["had some co-codamol", e("medication", { name: "Co-codamol" })],
    ["took my omeprazole", e("medication", { name: "Omeprazole" })],
    ["i've had my gabapentin", e("medication", { name: "Gabapentin" })],
    ["took naproxen", e("medication", { name: "Naproxen" })],
  ],
  drink: [
    ["had a coffee", e("drink", { type: "coffee" })],
    ["had two cups of tea", e("drink", { type: "tea", count: 2 })],
    ["drank a pint of water", e("drink", { type: "water", amount: 568 })],
    ["i've had three coffees", e("drink", { type: "coffee", count: 3 })],
    ["had a big glass of water", e("drink", { type: "water" })],
    ["had a can of coke", e("drink", { type: "fizzy" })],
  ],
  food: [
    ["had toast for breakfast", e("food", { meal: "breakfast", contains: ["gluten"] })],
    ["ate a cheese sandwich", e("food", { contains: ["gluten", "dairy"] })],
    ["had pasta for dinner", e("food", { meal: "dinner", contains: ["gluten"] })],
    ["had soup for lunch", e("food", { meal: "lunch" })],
  ],
  symptom: [
    ["feeling dizzy about a 4", e("symptom", { symptoms: ["dizziness"], severity: 4 })],
    ["really bloated a 6", e("symptom", { symptoms: ["bloating"], severity: 6 })],
    ["feel sick about a 5", e("symptom", { symptoms: ["nausea"], severity: 5 })],
    ["brain fog is a 7", e("symptom", { symptoms: ["brain-fog"], severity: 7 })],
    ["heart racing about a 6", e("symptom", { symptoms: ["palpitations"], severity: 6 })],
  ],
  bowel: [
    ["had a poo type 6", e("bowel", { bristol: 6 })],
    ["runny poo", e("bowel", { bristol: 7 })],
  ],
  period: [
    ["my period started it's heavy", e("period", { flow: "heavy" })],
    ["light bleeding", e("period", { flow: "light" })],
  ],
  appointment: [["saw the gp", e("appointment", { kind: "gp" })], ["had a blood test", e("appointment", { kind: "test" })]],
  bladder: [["had a wee 250 ml", e("bladder", { kind: "wee", volume: 250 })], ["had a little leak", e("bladder", { kind: "leak" })]],
};

export const HELD_OUT_PIECES: Record<string, Piece[]> = {
  sleep: [
    ["managed 5 hours sleep", e("sleep", { hours: 5 })],
    ["i was asleep for about 7 hours", e("sleep", { hours: 7 })],
    ["rubbish sleep only 4 hours", e("sleep", { hours: 4 })],
    ["sleep was decent 8 hours", e("sleep", { hours: 8 })],
  ],
  nap: [["snoozed for 50 minutes", e("nap", { minutes: 50 })], ["took a nap about half an hour", e("nap", { minutes: 30 })]],
  headache: [
    ["my head really hurts like a 7", e("headache", { severity: 7 })],
    ["there's a headache coming on a 3", e("headache", { severity: 3 })],
    ["woke up with a migraine 9 out of 10", e("headache", { severity: 9 })],
  ],
  pain: [
    ["my right ankle is playing up a 5", e("pain", { location: ["foot-r"], severity: 5 })],
    ["shooting pains down my left leg about a 7", e("pain", { severity: 7 })],
    ["neck's really stiff a 6", e("pain", { location: ["neck"], severity: 6 })],
    ["my wrists hurt 4 out of 10", e("pain", { location: ["hand-l", "hand-r"], severity: 4 })],
  ],
  energy: [
    ["i've got no energy at all", e("energy", { energy: 1 })],
    ["i'd say energy's about a 6", e("energy", { energy: 6 })],
    ["i'm so exhausted", e("energy", { energy: 1 })],
  ],
  mood: [["i'd put my mood at a 4", e("mood", { mood: 4 })], ["quite anxious a 7", e("mood", { anxiety: 7 })], ["mood's good about an 8", e("mood", { mood: 8 })]],
  medication: [
    ["i've taken an aspirin", e("medication", { name: "Aspirin" })],
    ["needed a tramadol", e("medication", { name: "Tramadol" })],
    ["had my morning mebeverine", e("medication", { name: "Mebeverine" })],
    ["took some buscopan", e("medication", { name: "Buscopan" })],
  ],
  drink: [
    ["just finished a mug of tea", e("drink", { type: "tea" })],
    ["got through four coffees", e("drink", { type: "coffee", count: 4 })],
    ["had half a litre of water", e("drink", { type: "water", amount: 500 })],
    ["had a glass of wine", e("drink", { type: "alcohol" })],
  ],
  food: [["grabbed a bagel", e("food", { contains: ["gluten"] })], ["had an omelette for lunch", e("food", { meal: "lunch", contains: ["eggs"] })], ["ate some crisps", e("food", {})]],
  symptom: [
    ["been queasy a 4", e("symptom", { symptoms: ["nausea"], severity: 4 })],
    ["bit light headed about a 3", e("symptom", { symptoms: ["dizziness"], severity: 3 })],
    ["awful heartburn a 7", e("symptom", { symptoms: ["reflux"], severity: 7 })],
  ],
  bowel: [["been for a poo and it was a type 3", e("bowel", { bristol: 3 })]],
  period: [["bleeding quite heavy", e("period", { flow: "heavy" })]],
  appointment: [["went to see the physio", e("appointment", { kind: "specialist" })]],
  bladder: [["had an accident wet myself", e("bladder", { kind: "leak" })]],
};

/** mulberry32: small, fast and the same everywhere. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const JOINS = [" ", " ", " ", " ", " and ", " and ", ", ", ". ", " then ", " also ", " and then ", " plus ", " oh and ", " but "];
const OPENERS = ["", "", "", "um ", "ok so ", "right ", "yeah so ", "so today ", "erm ", "well "];
const ASIDES = ["", "", "", "", " i think", " you know", " to be honest", " i guess", " or something", " again"];
const TEXT_SPEAK: [RegExp, string][] = [[/\babout\b/g, "abt"], [/\band\b/g, "n"], [/\breally\b/g, "rly"], [/\bhours\b/g, "hrs"], [/\bminutes\b/g, "mins"], [/ out of 10\b/g, "/10"], [/\bfor\b/g, "4"]];

/** One slip of the fingers inside a longer word: letters swapped, dropped or doubled. The first and last stay. */
function slip(word: string, r: () => number) {
  const i = 1 + Math.floor(r() * (word.length - 3));
  const kind = r();
  if (kind < 0.4) return word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2);
  if (kind < 0.75) return word.slice(0, i) + word.slice(i + 1);
  return word.slice(0, i) + word[i] + word.slice(i);
}

export type Mess = "run-on" | "rambling" | "text speak" | "typos";

export function generate(pieces: Record<string, Piece[]>, mess: Mess, count: number, seed: number): Case[] {
  const r = random(seed);
  const pick = <T,>(list: T[]) => list[Math.floor(r() * list.length)];
  return Array.from({ length: count }, () => {
    const diaries = Object.keys(pieces).map((d) => [r(), d] as const).sort((a, b) => a[0] - b[0]).map(([, d]) => d);
    const chosen = diaries.slice(0, 2 + Math.floor(r() * 6)).map((d) => pick(pieces[d]));
    let say = chosen.map(([s]) => s + (mess === "rambling" ? pick(ASIDES) : "")).reduce((all, s) => all + (mess === "run-on" ? " " : pick(JOINS)) + s);
    if (mess === "rambling") say = pick(OPENERS) + say;
    if (mess !== "rambling") say = say.replace(/'/g, "");
    if (mess === "text speak") for (const [re, to] of TEXT_SPEAK) if (r() < 0.6) say = say.replace(re, to);
    if (mess === "typos") say = say.split(" ").map((w) => (/^[a-z]{6,}$/.test(w) && r() < 0.2 ? slip(w, r) : w)).join(" ");
    return { say, expect: chosen.flatMap(([, ...x]) => x), note: `generated: ${mess}` };
  });
}

export const MESSES: Mess[] = ["run-on", "rambling", "text speak", "typos"];
export const generated = (count: number) => MESSES.map((m, i) => ({ mess: m, cases: generate(TUNED_PIECES, m, count, 1000 + i) }));
export const generatedHeldOut = (count: number) => MESSES.map((m, i) => ({ mess: m, cases: generate(HELD_OUT_PIECES, m, count, 9000 + i) }));
