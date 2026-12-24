/**
 * Realistic things people might say, with what the parser should make of them.
 * One table feeds both the unit tests and the accuracy script (`npm run voice:eval`).
 * Adding a case here adds it to both.
 *
 * `values` only needs the fields the case is about (extra parsed fields are
 * fine); arrays match as sets. `missing` is the list of required fields the
 * form will still ask for. `[]` means nothing should be logged.
 */
import type { FieldValue } from "@/lib/db";
import type { TrackerId } from "@/lib/trackers";

export interface Expected {
  tracker: TrackerId;
  values?: Record<string, FieldValue>;
  allDay?: boolean;
  /** Local time of day the entry should be set to, "HH:MM". */
  at?: string;
  missing?: string[];
  /** The fuzzy pass should be asking "Did you mean ...?" about this value, with nothing filled in. */
  suggest?: string;
}
export interface Case {
  say: string;
  expect: Expected[];
  /** Why the case is here, for ambiguous and negative ones. */
  note?: string;
}

export const e = (tracker: TrackerId, values: Record<string, FieldValue> = {}, rest: Omit<Expected, "tracker" | "values"> = {}): Expected => ({ tracker, values, ...rest });

const FIRST_BATCH: Case[] = [
  // ----- Drinks -----
  { say: "had two coffees and a glass of water this morning", expect: [e("drink", { type: "coffee", count: 2, amount: 600 }, { at: "09:00" }), e("drink", { type: "water", amount: 250 }, { at: "09:00" })] },
  { say: "I had a cup of tea", expect: [e("drink", { type: "tea", amount: 300 })] },
  { say: "drank a bottle of water", expect: [e("drink", { type: "water", amount: 500 })] },
  { say: "two litres of water today", expect: [e("drink", { type: "water", amount: 2000 }, { allDay: true })] },
  { say: "had three coffees and two teas all day", expect: [e("drink", { type: "coffee", count: 3 }, { allDay: true }), e("drink", { type: "tea", count: 2 }, { allDay: true })] },
  { say: "a pint of beer last night", expect: [e("drink", { type: "alcohol", amount: 568 })] },
  { say: "a glass of wine with dinner", expect: [e("drink", { type: "alcohol", amount: 175 })] },
  { say: "drank 500 ml of water", expect: [e("drink", { type: "water", amount: 500 })] },
  { say: "just had a decaf", expect: [e("drink", { type: "decaf" })] },
  { say: "a can of coke", expect: [e("drink", { type: "fizzy", amount: 330 })] },
  { say: "peppermint tea an hour ago", expect: [e("drink", { type: "herbal" })] },
  { say: "an energy drink at 3pm", expect: [e("drink", { type: "energy" }, { at: "15:00" })] },
  { say: "six coffees today in total", expect: [e("drink", { type: "coffee", count: 6, amount: 1800 }, { allDay: true })] },
  { say: "no coffee today", expect: [], note: "negation" },
  { say: "I haven't had any water", expect: [], note: "negation" },
  { say: "cut out tea and coffee", expect: [], note: "negation" },

  // ----- Sleep -----
  { say: "slept 6 hours", expect: [e("sleep", { hours: 6 })] },
  { say: "I slept six and a half hours last night", expect: [e("sleep", { hours: 6.5 })] },
  { say: "slept badly, about 5 hours", expect: [e("sleep", { hours: 5, quality: 3 })] },
  { say: "slept really well, 8 hours, woke up refreshed", expect: [e("sleep", { hours: 8, quality: 7, refreshed: "yes" })] },
  { say: "went to bed at 11pm and got up at 7am", expect: [e("sleep", { bedtime: "23:00", waketime: "07:00", hours: 8 })] },
  { say: "slept from 10:30pm to 6am", expect: [e("sleep", { bedtime: "22:30", waketime: "06:00", hours: 7.5 })] },
  { say: "terrible night, woke up 4 times and feel unrefreshed", expect: [e("sleep", { wakings: 4, refreshed: "no", quality: 2 }, { missing: ["hours"] })] },
  { say: "I slept", expect: [e("sleep", {}, { missing: ["hours"] })], note: "needs a follow-up question" },
  { say: "got 7 hours of sleep", expect: [e("sleep", { hours: 7 })] },
  { say: "slept for an hour and a half", expect: [e("sleep", { hours: 1.5 })], note: "no hint it is a nap, so it is read as night sleep" },
  { say: "hardly slept, maybe 3 hours", expect: [e("sleep", { hours: 3 })] },

  // ----- Naps -----
  { say: "napped twice for 20 minutes", expect: [e("nap", { minutes: 20 }), e("nap", { minutes: 20 })] },
  { say: "slept 6 hours, napped twice for 20 minutes", expect: [e("sleep", { hours: 6 }), e("nap", { minutes: 20 }), e("nap", { minutes: 20 })] },
  { say: "had a nap this afternoon for an hour", expect: [e("nap", { minutes: 60 }, { at: "15:00" })] },
  { say: "had a nap", expect: [e("nap", {}, { missing: ["minutes"] })], note: "needs a follow-up question" },
  { say: "two naps, 20 and 45 minutes", expect: [e("nap", { minutes: 20 }), e("nap", { minutes: 45 })] },
  { say: "napped for half an hour", expect: [e("nap", { minutes: 30 })] },
  { say: "a couple of naps today", expect: [e("nap", {}, { missing: ["minutes"] }), e("nap", {}, { missing: ["minutes"] })] },
  { say: "dozed off for 15 minutes after lunch", expect: [e("nap", { minutes: 15 })] },
  { say: "slept 20 minutes in the afternoon", expect: [e("nap", { minutes: 20 })], note: "a short daytime sleep is a nap" },
  { say: "power nap for 10 mins", expect: [e("nap", { minutes: 10 })] },

  // ----- Pain -----
  { say: "my left knee hurts, about a 6", expect: [e("pain", { location: ["knee-l"], severity: 6 })] },
  { say: "lower back pain 7 out of 10", expect: [e("pain", { location: ["lower-back"], severity: 7 })] },
  { say: "sharp pain in my right shoulder, 4 out of 10", expect: [e("pain", { location: ["shoulder-r"], severity: 4, character: ["stabbing"] })] },
  { say: "both knees are aching, about a 5", expect: [e("pain", { location: ["knee-l", "knee-r"], severity: 5, character: ["aching"] })] },
  { say: "stomach pain, really bad", expect: [e("pain", { location: ["tummy-upper"], severity: 9 })] },
  { say: "my knee hurts", expect: [e("pain", {}, { missing: ["location", "severity"] })], note: "side is unknown, so it asks" },
  { say: "burning pain in my feet, 6 out of 10", expect: [e("pain", { location: ["foot-l", "foot-r"], severity: 6, character: ["burning"] })] },
  { say: "neck is sore, 3", expect: [e("pain", { location: ["neck"], severity: 3 })] },
  { say: "pain all over today, about an 8", expect: [e("pain", { location: ["all-over"], severity: 8 })] },
  { say: "pain in my joints, 5 out of 10", expect: [e("pain", { location: ["joints"], severity: 5 })] },
  { say: "I'm in pain", expect: [e("pain", {}, { missing: ["location", "severity"] })] },

  // ----- Headache -----
  { say: "bad headache on the left side about a 7, took ibuprofen", expect: [e("headache", { severity: 7, location: ["temple-l"], medClass: ["simple"] }), e("medication", { name: "Ibuprofen" })] },
  { say: "migraine behind my right eye, 8 out of 10", expect: [e("headache", { severity: 8, location: ["eye-r"] })] },
  { say: "headache for 3 hours, 5 out of 10", expect: [e("headache", { severity: 5, durationHours: 3 })] },
  { say: "mild headache", expect: [e("headache", { severity: 3 })] },
  { say: "terrible migraine at the back of my head", expect: [e("headache", { severity: 9, location: ["back-head-l", "back-head-r"] })] },
  { say: "I've got a headache", expect: [e("headache", {}, { missing: ["severity"] })] },
  { say: "headache across my forehead, a 4, took paracetamol 500mg", expect: [e("headache", { severity: 4, location: ["forehead"], medClass: ["simple"] }), e("medication", { name: "Paracetamol", dose: "500mg" })] },
  { say: "head is pounding, about a 6", expect: [e("headache", { severity: 6 })] },
  { say: "took sumatriptan for my migraine, 7 out of 10", expect: [e("headache", { severity: 7, medClass: ["triptan"] }), e("medication", { name: "Sumatriptan" })] },

  // ----- Medication -----
  { say: "took ibuprofen 400mg", expect: [e("medication", { name: "Ibuprofen", dose: "400mg", kind: "otc" })] },
  { say: "took my mebeverine", expect: [e("medication", { name: "Mebeverine" })] },
  { say: "had two paracetamol this morning", expect: [e("medication", { name: "Paracetamol" }, { at: "09:00" })] },
  { say: "took my vitamin d", expect: [e("medication", { name: "Vitamin D", kind: "supplement" })] },
  { say: "took my tablets", expect: [e("medication", {}, { missing: ["name"] })], note: "no name, so it asks" },
  { say: "I didn't take my meds", expect: [], note: "negation" },
  { say: "took a nap", expect: [e("nap", {}, { missing: ["minutes"] })], note: "'took a' is not a medicine" },
  { say: "took omeprazole at 8am", expect: [e("medication", { name: "Omeprazole" }, { at: "08:00" })] },

  // ----- Energy -----
  { say: "energy was low today, about a 3", expect: [e("energy", { energy: 3 })] },
  { say: "energy is 6 out of 10", expect: [e("energy", { energy: 6 })] },
  { say: "feeling exhausted", expect: [e("energy", { energy: 1 })] },
  { say: "really tired today", expect: [e("energy", { energy: 2 })] },
  { say: "had a crash after the shops", expect: [e("energy", { crash: "moderate" }, { missing: ["energy"] })] },
  { say: "energy great today", expect: [e("energy", { energy: 9 })] },
  { say: "stayed in bed all day, energy about a 2", expect: [e("energy", { energy: 2, activity: "bed" })] },
  { say: "an energy drink", expect: [e("drink", { type: "energy" })], note: "not an energy rating" },
  { say: "woke up exhausted", expect: [e("sleep", { refreshed: "no" }, { missing: ["hours"] })], note: "belongs to sleep, not energy" },

  // ----- Mood -----
  { say: "mood is about a 5", expect: [e("mood", { mood: 5 })] },
  { say: "feeling really low today", expect: [e("mood", { mood: 2 })] },
  { say: "mood 6, stress 8", expect: [e("mood", { mood: 6, stress: 8 })] },
  { say: "feeling very stressed, about an 8", expect: [e("mood", { stress: 8 }, { missing: ["mood"] })] },
  { say: "I'm anxious", expect: [e("mood", { anxiety: 6 }, { missing: ["mood"] })] },
  { say: "feeling happy today", expect: [e("mood", { mood: 7 })] },
  { say: "a bit stressed at work", expect: [e("mood", { stress: 4 }, { missing: ["mood"] })] },

  // ----- Recap -----
  { say: "today was a 4 out of 10 overall", expect: [e("recap", { overall: 4 }, { allDay: true })] },
  { say: "rate my day a 7", expect: [e("recap", { overall: 7 }, { allDay: true })] },
  { say: "today was a rough day", expect: [e("recap", { overall: 3 }, { allDay: true })] },
  { say: "end of day recap, overall 6, energy 4, mood 7, pain 3", expect: [e("recap", { overall: 6, energy: 4, mood: 7, pain: 3 }, { allDay: true })] },
  { say: "today was a good day overall", expect: [e("recap", { overall: 7 }, { allDay: true })] },
  { say: "daily recap", expect: [e("recap", {}, { allDay: true, missing: ["overall"] })] },

  // ----- Symptoms -----
  { say: "feeling nauseous, about a 4", expect: [e("symptom", { symptoms: ["nausea"], severity: 4 })] },
  { say: "dizzy when I stood up, 5 out of 10", expect: [e("symptom", { symptoms: ["dizziness"], severity: 5 })] },
  { say: "really bloated after lunch", expect: [e("symptom", { symptoms: ["bloating"], severity: 8 })] },
  { say: "bad brain fog today, 7", expect: [e("symptom", { symptoms: ["brain-fog"], severity: 7 })] },
  { say: "heart racing, palpitations, about a 6", expect: [e("symptom", { symptoms: ["palpitations"], severity: 6 })] },
  { say: "chest pain this morning", expect: [e("symptom", { symptoms: ["chest-pain"] }, { missing: ["severity"] })], note: "never read as a general pain entry, so the safety note shows" },
  { say: "nausea about a 3 and bloating about a 5", expect: [e("symptom", { symptoms: ["nausea"], severity: 3 }), e("symptom", { symptoms: ["bloating"], severity: 5 })] },
  { say: "pins and needles in my hands, 4", expect: [e("symptom", { symptoms: ["numbness-tingling"], severity: 4 })] },

  // ----- Food -----
  { say: "had porridge for breakfast", expect: [e("food", { meal: "breakfast", items: "porridge" })] },
  { say: "ate pasta and cheese for dinner", expect: [e("food", { meal: "dinner", contains: ["gluten", "dairy"] })] },
  { say: "had a sandwich at lunchtime", expect: [e("food", { meal: "lunch", contains: ["gluten"] }, { at: "12:30" })] },
  { say: "ate a curry last night", expect: [e("food", { contains: ["spicy"] }, { missing: ["meal"] })] },
  { say: "had toast and a coffee for breakfast", expect: [e("food", { meal: "breakfast", items: "toast" }), e("drink", { type: "coffee" })] },
  { say: "snacked on some biscuits", expect: [e("food", { meal: "snack", contains: ["gluten"] })] },

  // ----- Bowel -----
  { say: "went for a poo, type 4", expect: [e("bowel", { bristol: 4 })] },
  { say: "loose poo, quite urgent", expect: [e("bowel", { bristol: 6, urgency: "urgent" })] },
  { say: "hard lumpy stool, strained", expect: [e("bowel", { bristol: 2, straining: true })] },
  { say: "watery poo with blood on the paper", expect: [e("bowel", { bristol: 7, blood: "paper" })] },
  { say: "went to the loo", expect: [e("bowel", {}, { missing: ["bristol"] })], note: "ambiguous with a wee, read as a bowel movement" },
  { say: "runny poo twice today", expect: [e("bowel", { bristol: 7 })] },

  // ----- Bladder -----
  { say: "had a wee, 300 ml", expect: [e("bladder", { kind: "wee", volume: 300 })] },
  { say: "had a leak when I sneezed", expect: [e("bladder", { kind: "leak" })] },
  { say: "peed four times", expect: [e("bladder", { kind: "wee" })] },

  // ----- Period -----
  { say: "my period started, heavy flow", expect: [e("period", { flow: "heavy" })] },
  { say: "light period today with cramps about a 5", expect: [e("period", { flow: "light", pain: 5 })] },
  { say: "just spotting today", expect: [e("period", { flow: "spotting" })] },
  { say: "period cramps, 6 out of 10", expect: [e("period", { pain: 6 }, { missing: ["flow"] })] },
  { say: "large clots and heavy bleeding", expect: [e("period", { flow: "heavy", clots: "large" })] },

  // ----- Appointments -----
  { say: "saw the GP this morning", expect: [e("appointment", { kind: "gp" }, { at: "09:00" })] },
  { say: "had a blood test yesterday", expect: [e("appointment", { kind: "test" })] },
  { say: "went to see Dr Patel at the hospital", expect: [e("appointment", { kind: "specialist", with: "Dr Patel" })] },
  { say: "I have an appointment tomorrow with the nurse", expect: [], note: "future, not something that happened" },

  // ----- Several areas in one go -----
  { say: "slept 6 hours, napped twice for 20 minutes, energy was low, about a 3", expect: [e("sleep", { hours: 6 }), e("nap", { minutes: 20 }), e("nap", { minutes: 20 }), e("energy", { energy: 3 })] },
  { say: "bad headache about an 8, took ibuprofen and had a glass of water", expect: [e("headache", { severity: 8, medClass: ["simple"] }), e("medication", { name: "Ibuprofen" }), e("drink", { type: "water" })] },
  { say: "knee pain left side 5, mood about a 6 and two coffees this morning", expect: [e("pain", { location: ["knee-l"], severity: 5 }), e("mood", { mood: 6 }), e("drink", { type: "coffee", count: 2 })] },

  // ----- Nothing to log -----
  { say: "hello", expect: [] },
  { say: "what's the weather like", expect: [] },
  { say: "", expect: [] },
  { say: "I went for a walk and it was lovely", expect: [], note: "nothing about health or a diary" },
  { say: "thanks, that's all", expect: [] },
  { say: "tea time soon", expect: [], note: "a meal time, not a drink" },
];

/** The second batch: written after the parser was tuned on the first, and since folded in once it passed. */
const SECOND_BATCH: Case[] = [
  { say: "just finished a big mug of coffee", expect: [e("drink", { type: "coffee" })] },
  { say: "drank about a litre of water this afternoon", expect: [e("drink", { type: "water", amount: 1000 }, { at: "15:00" })] },
  { say: "three cups of tea so far today", expect: [e("drink", { type: "tea", count: 3 }, { allDay: true })] },
  { say: "I've had a couple of glasses of wine", expect: [e("drink", { type: "alcohol", count: 2 })] },
  { say: "orange juice with breakfast", expect: [e("drink", { type: "squash" })] },
  { say: "not much sleep, five hours maybe", expect: [e("sleep", { hours: 5 })] },
  { say: "I only slept about four hours and it was really restless", expect: [e("sleep", { hours: 4, quality: 3 })] },
  { say: "eight hours of sleep, feeling refreshed", expect: [e("sleep", { hours: 8, refreshed: "yes" })], note: "'feeling refreshed' is a sleep word, not a mood" },
  { say: "had a quick nap after lunch, about forty minutes", expect: [e("nap", { minutes: 40 })] },
  { say: "napped three times today, an hour each", expect: [e("nap", { minutes: 60 }), e("nap", { minutes: 60 }), e("nap", { minutes: 60 })] },
  { say: "my right hip is really sore, six out of ten", expect: [e("pain", { location: ["hip-r"], severity: 6 })] },
  { say: "throbbing pain in my left calf, a 7", expect: [e("pain", { location: ["calf-l"], severity: 7, character: ["throbbing"] })] },
  { say: "upper back is aching, maybe a four", expect: [e("pain", { location: ["upper-back"], severity: 4 })] },
  { say: "terrible migraine on the right side, ten out of ten", expect: [e("headache", { severity: 10, location: ["temple-r"] })] },
  { say: "dull headache since this morning, about a 3", expect: [e("headache", { severity: 3 })] },
  { say: "took two ibuprofen about an hour ago", expect: [e("medication", { name: "Ibuprofen" })] },
  { say: "popped a paracetamol", expect: [e("medication", { name: "Paracetamol" })] },
  { say: "taken my amitriptyline 10mg", expect: [e("medication", { name: "Amitriptyline", dose: "10mg" })] },
  { say: "energy levels are rock bottom, one out of ten", expect: [e("energy", { energy: 1 })] },
  { say: "I'm shattered today", expect: [e("energy", { energy: 1 })] },
  { say: "feeling pretty good, energy about a 7", expect: [e("energy", { energy: 7 })] },
  { say: "mood has been quite low, around a 3", expect: [e("mood", { mood: 3 })] },
  { say: "feeling anxious, anxiety about a 7", expect: [e("mood", { anxiety: 7 }, { missing: ["mood"] })] },
  { say: "it's been a great day overall", expect: [e("recap", { overall: 9 }, { allDay: true })] },
  { say: "give today a five out of ten", expect: [e("recap", { overall: 5 }, { allDay: true })], note: "no obvious recap wording" },
  { say: "feeling sick, a 6 out of 10", expect: [e("symptom", { symptoms: ["nausea"], severity: 6 })] },
  { say: "I fainted earlier", expect: [e("symptom", { symptoms: ["fainting"] }, { missing: ["severity"] })] },
  { say: "really dizzy this morning", expect: [e("symptom", { symptoms: ["dizziness"] }, { at: "09:00" })] },
  { say: "had scrambled eggs on toast for breakfast", expect: [e("food", { meal: "breakfast", contains: ["gluten", "eggs"] })] },
  { say: "for dinner I ate chicken and rice", expect: [e("food", { meal: "dinner" })] },
  { say: "pizza for lunch", expect: [e("food", { meal: "lunch", contains: ["gluten"] })], note: "no eating verb" },
  { say: "type 6 poo this morning", expect: [e("bowel", { bristol: 6 }, { at: "09:00" })] },
  { say: "had diarrhoea and went to the toilet five times", expect: [e("bowel", { bristol: 7 })] },
  { say: "bit of blood in the toilet after a poo", expect: [e("bowel", { blood: "bowl" }, { missing: ["bristol"] })] },
  { say: "wee was 250 ml", expect: [e("bladder", { kind: "wee", volume: 250 })] },
  { say: "got my period this morning, medium flow", expect: [e("period", { flow: "medium" }, { at: "09:00" })] },
  { say: "really painful period today, about an 8", expect: [e("period", { pain: 8 }, { missing: ["flow"] })] },
  { say: "saw my doctor at 2pm", expect: [e("appointment", { kind: "gp" }, { at: "14:00" })] },
  { say: "went for an MRI scan yesterday", expect: [e("appointment", { kind: "test" })] },
  { say: "slept five hours, had a headache about a 6 and took paracetamol", expect: [e("sleep", { hours: 5 }), e("headache", { severity: 6 }), e("medication", { name: "Paracetamol" })] },
  { say: "two coffees, a bad migraine about an 8 and I'm exhausted", expect: [e("drink", { type: "coffee", count: 2 }), e("headache", { severity: 8 }), e("energy", { energy: 1 })] },
  { say: "napped for forty five minutes and my knees are sore, 5 out of 10", expect: [e("nap", { minutes: 45 }), e("pain", { location: ["knee-l", "knee-r"], severity: 5 })] },
  { say: "can you remind me to book an appointment", expect: [], note: "a request, not something that happened" },
  { say: "I love this app", expect: [] },
  { say: "my sister has terrible migraines", expect: [], note: "about someone else", },
  { say: "tomorrow I'm going to try cutting down on coffee", expect: [] },
  { say: "water", expect: [], note: "a single word" },
  { say: "the dog needs a walk", expect: [] },
];

/** Added with the chrono-node and snapshot work, where a diary had fewer than eight cases or times needed more cover. */
const THIRD_BATCH: Case[] = [
  // ----- Appointments -----
  { say: "saw my consultant at 11am", expect: [e("appointment", { kind: "specialist" }, { at: "11:00" })] },
  { say: "went to A&E last night", expect: [e("appointment", { kind: "urgent" })] },
  { say: "had an MRI scan this morning", expect: [e("appointment", { kind: "test" }, { at: "09:00" })] },
  { say: "had a telephone appointment with the GP at 3pm", expect: [e("appointment", { kind: "gp" }, { at: "15:00" })] },
  { say: "saw the nurse yesterday afternoon", expect: [e("appointment", { kind: "nurse" }, { at: "15:00" })] },
  // ----- Bladder -----
  { say: "went for a wee, about 200 ml", expect: [e("bladder", { kind: "wee", volume: 200 })] },
  { say: "wet myself on the bus", expect: [e("bladder", { kind: "leak" })] },
  { say: "peed 150 ml at 7am", expect: [e("bladder", { kind: "wee", volume: 150 }, { at: "07:00" })] },
  { say: "a little leak after laughing", expect: [e("bladder", { kind: "leak" })] },
  { say: "weed 400 ml this morning", expect: [e("bladder", { kind: "wee", volume: 400 }, { at: "09:00" })] },
  // ----- Period -----
  { say: "period finished today", expect: [e("period", { flow: "none" })] },
  { say: "bleeding is flooding, large clots", expect: [e("period", { flow: "flooding", clots: "large" })] },
  { say: "medium flow today, a bit of cramping about a 3", expect: [e("period", { flow: "medium", pain: 3 })] },
  // ----- Times -----
  { say: "a cup of tea at half past 8", expect: [e("drink", { type: "tea" }, { at: "08:30" })] },
  { say: "napped at 1 oclock for 20 minutes", expect: [e("nap", { minutes: 20 }, { at: "13:00" })] },
  { say: "took paracetamol yesterday evening", expect: [e("medication", { name: "Paracetamol" }, { at: "19:00" })] },
  { say: "took ibuprofen at 8am and a coffee at 2pm", expect: [e("medication", { name: "Ibuprofen" }, { at: "08:00" }), e("drink", { type: "coffee" }, { at: "14:00" })] },
  { say: "headache about a 6 half an hour ago", expect: [e("headache", { severity: 6 }, { at: "15:00" })] },
  { say: "took ibuprofen 3 days ago", expect: [e("medication", { name: "Ibuprofen" }, { at: "12:00" })] },
  { say: "took ibuprofen tomorrow", expect: [e("medication", { name: "Ibuprofen" })], note: "no time is read from a future word" },
];

/**
 * Speech recognition mangling a medicine or symptom. These are never filled in silently: the entry
 * is made with the guessed field empty and a "Did you mean ...?" question (`suggest`).
 */
const FUZZY_BATCH: Case[] = [
  { say: "took ibuprophen", expect: [e("medication", {}, { suggest: "Ibuprofen", missing: ["name"] })] },
  { say: "took some coco damol this morning", expect: [e("medication", {}, { suggest: "Co-codamol", missing: ["name"], at: "09:00" })] },
  { say: "took two nap rocks in", expect: [e("medication", {}, { suggest: "Naproxen", missing: ["name"] })] },
  { say: "popped a parasetamol 500mg", expect: [e("medication", { dose: "500mg" }, { suggest: "Paracetamol", missing: ["name"] })] },
  { say: "took my gabapentine at 8am", expect: [e("medication", {}, { suggest: "Gabapentin", missing: ["name"], at: "08:00" })] },
  { say: "I've got a migrane, about a 6", expect: [e("headache", { severity: 6 }, { suggest: "migraine", missing: ["confirm"] })] },
  { say: "feeling nauseus, about a 4", expect: [e("symptom", { severity: 4 }, { suggest: "nausea", missing: ["symptoms"] })] },
  { say: "dizzyness when I stand up, 5", expect: [e("symptom", { severity: 5 }, { suggest: "dizziness", missing: ["symptoms"] })] },
  { say: "I didn't take my ibuprophen", expect: [], note: "negation holds for a guess too" },
  { say: "took ibuprofen", expect: [e("medication", { name: "Ibuprofen" })], note: "spelt right, so nothing to ask" },
  { say: "mornings are my worst time", expect: [], note: "morning is not morphine" },
  { say: "I sat down for ten minutes and rested", expect: [], note: "no look-alike words" },
];

export const CASES: Case[] = [...FIRST_BATCH, ...SECOND_BATCH, ...THIRD_BATCH, ...FUZZY_BATCH];
