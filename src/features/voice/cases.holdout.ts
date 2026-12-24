/**
 * The held-out set. Written before the compromise and fuse.js steps, and not
 * used to tune the parser afterwards: it exists to say how the parser copes
 * with wording nobody fitted it to. Reported separately by `npm run voice:eval`.
 *
 * Rules for this file:
 * - Do not change the parser to make a case here pass. If a case keeps failing,
 *   copy it into `cases.ts`, fix the parser there, and leave a note below.
 * - A case may be corrected only when its expectation is genuinely wrong
 *   (say so in the commit message).
 * - Keep the wording realistic: British English, lower case, no punctuation,
 *   the odd misheard drug name.
 */
import type { Case } from "./cases";
import { e } from "./cases";

export const HOLDOUT: Case[] = [
  // ----- Drinks -----
  { say: "had a flat white and a bottle of water at 11am", expect: [e("drink", { type: "coffee" }, { at: "11:00" }), e("drink", { type: "water", amount: 500 }, { at: "11:00" })] },
  { say: "ive had about three mugs of tea since breakfast", expect: [e("drink", { type: "tea", count: 3 })] },
  { say: "a large glass of red wine last night", expect: [e("drink", { type: "alcohol" })] },
  { say: "drank a litre and a half of water today", expect: [e("drink", { type: "water", amount: 1500 }, { allDay: true })] },
  { say: "half a pint of cider an hour ago", expect: [e("drink", { type: "alcohol" }, { at: "14:30" })] },
  { say: "no alcohol this week", expect: [], note: "negation" },
  // ----- Sleep -----
  { say: "slept like a log nine hours", expect: [e("sleep", { hours: 9, quality: 9 })] },
  { say: "only got around four hours kept waking up", expect: [e("sleep", { hours: 4 })] },
  { say: "went to bed at half ten and woke up at six", expect: [e("sleep", { bedtime: "22:30", waketime: "06:00" })] },
  { say: "couldnt sleep last night", expect: [e("sleep", {}, { missing: ["hours"] })] },
  { say: "slept seven hours but woke up three times", expect: [e("sleep", { hours: 7, wakings: 3 })] },
  // ----- Naps -----
  { say: "snoozed on the sofa for forty minutes", expect: [e("nap", { minutes: 40 })] },
  { say: "had two little naps today ten minutes each", expect: [e("nap", { minutes: 10 }), e("nap", { minutes: 10 })] },
  { say: "took a nap at 2pm for an hour", expect: [e("nap", { minutes: 60 }, { at: "14:00" })] },
  { say: "dozed off in the chair for about twenty five minutes", expect: [e("nap", { minutes: 25 })] },
  // ----- Pain -----
  { say: "my lower back is killing me today seven out of ten", expect: [e("pain", { location: ["lower-back"], severity: 7 })] },
  { say: "sore left shoulder and neck a four", expect: [e("pain", { location: ["shoulder-l", "neck"], severity: 4 })] },
  { say: "shooting pain in my right thigh six out of ten", expect: [e("pain", { location: ["thigh-r"], severity: 6, character: ["shooting"] })] },
  { say: "stabbing pain in my tummy after eating maybe a five", expect: [e("pain", { location: ["tummy-lower"], severity: 5, character: ["stabbing"] })] },
  { say: "both wrists are really sore this morning a six", expect: [e("pain", { location: ["hand-l", "hand-r"], severity: 6 }, { at: "09:00" })] },
  // ----- Headache -----
  { say: "woke up with a pounding headache about an eight took two co-codamol", expect: [e("headache", { severity: 8, medClass: ["combination"] }), e("medication", { name: "Co-codamol" })] },
  { say: "migraine again left temple seven out of ten lasted about four hours", expect: [e("headache", { severity: 7, location: ["temple-l"], durationHours: 4 })] },
  { say: "slight headache behind my eyes", expect: [e("headache", { severity: 3, location: ["eye-l", "eye-r"] })] },
  { say: "tension headache across the back of my head a five", expect: [e("headache", { severity: 5, location: ["back-head-l", "back-head-r"] })] },
  { say: "had a bad headache yesterday afternoon about a seven", expect: [e("headache", { severity: 7 }, { at: "15:00" })] },
  // ----- Medication -----
  { say: "took my gabapentin 300mg at 8 oclock this morning", expect: [e("medication", { name: "Gabapentin", dose: "300mg" }, { at: "08:00" })] },
  { say: "had a nurofen about an hour ago", expect: [e("medication", { name: "Ibuprofen" }, { at: "14:30" })] },
  { say: "popped two paracetamol and a naproxen", expect: [e("medication", { name: "Paracetamol" }), e("medication", { name: "Naproxen" })] },
  { say: "took my iron tablets and vitamin d", expect: [e("medication", { kind: "supplement" }), e("medication", { name: "Vitamin D" })] },
  { say: "took sertraline 50mg", expect: [e("medication", { name: "Sertraline", dose: "50mg" })] },
  { say: "i forgot to take my tablets", expect: [], note: "negation" },
  // ----- Misheard drug names -----
  { say: "took ibuprofin 400", expect: [e("medication", { name: "Ibuprofen" })] },
  { say: "took two paracetemol", expect: [e("medication", { name: "Paracetamol" })] },
  { say: "took my amitryptiline", expect: [e("medication", { name: "Amitriptyline" })] },
  { say: "took some cocodamol this morning", expect: [e("medication", { name: "Co-codamol" }, { at: "09:00" })] },
  { say: "had a sumatripton for my migraine about a six", expect: [e("headache", { severity: 6, medClass: ["triptan"] }), e("medication", { name: "Sumatriptan" })] },
  // ----- Energy -----
  { say: "no energy at all today", expect: [e("energy", { energy: 1 })] },
  { say: "pretty wiped after the school run energy about a four", expect: [e("energy", { energy: 4 })] },
  { say: "had a lovely day felt full of energy", expect: [e("energy", { energy: 9 })] },
  { say: "spent the whole day on the sofa energy a two", expect: [e("energy", { energy: 2 })] },
  // ----- Mood -----
  { say: "feeling a bit down today mood a four", expect: [e("mood", { mood: 4 })] },
  { say: "really anxious about the results anxiety seven", expect: [e("mood", { anxiety: 7 }, { missing: ["mood"] })] },
  { say: "im in a good mood about an eight", expect: [e("mood", { mood: 8 })] },
  { say: "feeling tearful and stressed", expect: [e("mood", {}, { missing: ["mood"] })] },
  // ----- Recap -----
  { say: "today was an awful day about a two", expect: [e("recap", { overall: 2 }, { allDay: true })] },
  { say: "give the day a six out of ten", expect: [e("recap", { overall: 6 }, { allDay: true })] },
  { say: "overall today was okay", expect: [e("recap", { overall: 5 }, { allDay: true })] },
  { say: "end of day recap overall 5 energy 3 mood 6 sleep 7", expect: [e("recap", { overall: 5, energy: 3, mood: 6, sleepQuality: 7 }, { allDay: true })] },
  // ----- Symptoms -----
  { say: "my hearts been racing since lunch about a six", expect: [e("symptom", { symptoms: ["palpitations"], severity: 6 })] },
  { say: "feeling really lightheaded when i stand up seven", expect: [e("symptom", { symptoms: ["dizziness"], severity: 7 })] },
  { say: "sweating loads at night soaked the sheets", expect: [e("symptom", { symptoms: ["night-sweats"] })] },
  { say: "i had a fever last night", expect: [e("symptom", { symptoms: ["fever"] }, { missing: ["severity"] })] },
  { say: "constipated all week and very bloated", expect: [e("symptom", { symptoms: ["constipation", "bloating"] })] },
  // ----- Food -----
  { say: "had cereal and a banana for breakfast", expect: [e("food", { meal: "breakfast", contains: ["gluten", "fruit"] })] },
  { say: "chicken curry and rice for dinner last night", expect: [e("food", { meal: "dinner", contains: ["spicy"] })] },
  { say: "grabbed a cheese sandwich at 1pm", expect: [e("food", { contains: ["gluten", "dairy"] }, { at: "13:00" })] },
  { say: "ate loads of chocolate and crisps this evening", expect: [e("food", {}, { missing: ["meal"] })] },
  { say: "skipped lunch", expect: [], note: "negation" },
  // ----- Bowel -----
  { say: "bad stomach been to the loo five times all runny", expect: [e("bowel", { bristol: 7 })] },
  { say: "hard little pellets this morning type 1", expect: [e("bowel", { bristol: 1 }, { at: "09:00" })] },
  { say: "normal poo at 7am", expect: [e("bowel", { bristol: 4 }, { at: "07:00" })] },
  { say: "mucus in my stool and it hurt to go", expect: [e("bowel", { mucus: true }, { missing: ["bristol"] })] },
  // ----- Bladder -----
  { say: "needed a wee again only about 100 ml", expect: [e("bladder", { kind: "wee", volume: 100 })] },
  { say: "slight leak when i coughed", expect: [e("bladder", { kind: "leak" })] },
  { say: "up three times in the night for a wee", expect: [e("bladder", { kind: "wee" })] },
  // ----- Period -----
  { say: "period started this morning quite heavy with clots", expect: [e("period", { flow: "heavy", clots: "small" }, { at: "09:00" })] },
  { say: "day three of my period flow is light now", expect: [e("period", { flow: "light" })] },
  { say: "bad period pain an eight took ibuprofen", expect: [e("period", { pain: 8 }, { missing: ["flow"] }), e("medication", { name: "Ibuprofen" })] },
  { say: "bleeding between periods", expect: [e("period", {}, { missing: ["flow"] })] },
  // ----- Appointments -----
  { say: "went to the hospital for my endoscopy yesterday", expect: [e("appointment", { kind: "test" })] },
  { say: "saw the physio at 10am", expect: [e("appointment", { kind: "specialist" }, { at: "10:00" })] },
  { say: "had a chat with the pharmacist this afternoon", expect: [e("appointment", { kind: "nurse" }, { at: "15:00" })] },
  { say: "ive got a gp appointment next week", expect: [], note: "future" },
  // ----- Several diaries in one sentence -----
  { say: "rough night slept five hours woke up three times and im really tired", expect: [e("sleep", { hours: 5, wakings: 3 }), e("energy", { energy: 2 })] },
  { say: "migraine this morning about an eight so i took sumatriptan and then napped for an hour", expect: [e("headache", { severity: 8, medClass: ["triptan"] }, { at: "09:00" }), e("medication", { name: "Sumatriptan" }), e("nap", { minutes: 60 })] },
  { say: "two teas and toast for breakfast and i took my mebeverine", expect: [e("drink", { type: "tea", count: 2 }), e("food", { meal: "breakfast" }), e("medication", { name: "Mebeverine" })] },
  // ----- Nothing to log -----
  { say: "no headache today", expect: [], note: "negation" },
  { say: "did the school run and then went shopping", expect: [] },
  { say: "she took paracetamol for her back", expect: [], note: "someone else" },
  { say: "remember to take my tablets tonight", expect: [], note: "a reminder, not something that happened" },
  { say: "ok thanks bye", expect: [] },
];
