/**
 * More brain dumps, written after the parser first coped with the ones in
 * cases.braindump.ts, by people-shaped scenario: the same rules apply.
 */
import type { Case } from "./cases";
import { e } from "./cases";

/** Someone with ME/CFS or fibromyalgia, low on words. */
const FATIGUE: Case[] = [
  { say: "bad day in bed all day energy 1 pain everywhere 7 slept most of it", expect: [e("recap", { overall: 3 }), e("energy", { energy: 1, activity: "bed" }), e("pain", { location: ["all-over"], severity: 7 }), e("sleep", {})] },
  { say: "pushed through yesterday paying for it today energy 2 legs like lead", expect: [e("energy", { energy: 2 })] },
  { say: "cant do anything today wiped out brain fog 9", expect: [e("energy", { energy: 1 }), e("symptom", { symptoms: ["brain-fog"], severity: 9 })] },
  { say: "energy about a 4 this morning down to a 2 now", expect: [e("energy", {})] },
  { say: "pem crash after shopping rested all day energy 2 slept 11 hours unrefreshed", expect: [e("energy", { energy: 2, activity: "rest" }), e("sleep", { hours: 11, refreshed: "no" })] },
  { say: "muscles ache all over like flu about a 6 temperature normal", expect: [e("pain", { location: ["all-over"], severity: 6 })] },
  { say: "tired but wired slept 3 hours heart pounding at night anxious 6", expect: [e("energy", {}), e("sleep", { hours: 3 }), e("symptom", { symptoms: ["palpitations"] }), e("mood", { anxiety: 6 })] },
  { say: "had two naps today one for an hour one for 20 minutes still shattered", expect: [e("nap", { minutes: 60 }), e("nap", { minutes: 20 }), e("energy", { energy: 1 })] },
  { say: "skin hurts to touch 5 everything aches", expect: [e("pain", {})] },
  { say: "elbows and wrists sore 5 hips worse 7", expect: [e("pain", { location: ["forearm-l", "forearm-r", "hand-l", "hand-r"], severity: 5 }), e("pain", { location: ["hip-l", "hip-r"], severity: 7 })] },
];

/** Gut diaries: food, then what it did. */
const GUT: Case[] = [
  { say: "beans on toast for tea then an hour later doubled over tummy pain 8 had to run to the loo type 7", expect: [e("food", { meal: "dinner", contains: ["gluten", "beans"] }), e("pain", { location: ["tummy-lower"], severity: 8 }), e("bowel", { bristol: 7 })] },
  { say: "ok lunch was a chicken wrap and crisps felt ok then bloated 7 by 3pm", expect: [e("food", { meal: "lunch", contains: ["gluten"] }), e("symptom", { symptoms: ["bloating"], severity: 7 })] },
  { say: "no poo for two days feel full and sick 4 had prunes and loads of water", expect: [e("symptom", { symptoms: ["nausea"], severity: 4 }), e("drink", { type: "water" })] },
  { say: "3 poos before 10am all type 6 mucus in the last one", expect: [e("bowel", { bristol: 6, mucus: true })] },
  { say: "had a poo type 2 had to strain a lot bit of blood on the paper", expect: [e("bowel", { bristol: 2, straining: true, blood: "paper" })] },
  { say: "porridge with milk for breakfast then cramps about 5 then the runs", expect: [e("food", { meal: "breakfast", contains: ["dairy"] }), e("pain", { severity: 5, character: ["cramping"] }), e("symptom", { symptoms: ["diarrhoea"] })] },
  { say: "acid reflux kept me up 6 slept 4 hours took lansoprazole this morning", expect: [e("symptom", { symptoms: ["reflux"], severity: 6 }), e("sleep", { hours: 4 }), e("medication", { name: "Lansoprazole" })] },
  { say: "ate garlic bread yesterday regret it stomach in agony 9", expect: [e("food", { contains: ["gluten"] }), e("pain", { location: ["tummy-upper"], severity: 9 })] },
  { say: "threw up my breakfast it was cereal feel better now nausea 2", expect: [e("symptom", { symptoms: ["vomiting", "nausea"], severity: 2 })] },
  { say: "wind really bad today and gurgly had lentil soup last night", expect: [e("symptom", { symptoms: ["wind"] }), e("food", { contains: ["beans"] })] },
  { say: "nearly didnt make it to the loo very urgent watery 7", expect: [e("bowel", { bristol: 7, urgency: "urgent" })] },
  { say: "snacked on nuts and an apple stomach fine", expect: [e("food", { meal: "snack", contains: ["nuts", "fruit"] })] },
];

/** Migraine, PoTS, periods, bladder, joints. */
const CONDITIONS: Case[] = [
  { say: "aura started at 10am then the migraine hit 9 out of 10 took zolmitriptan slept it off for 3 hours", expect: [e("headache", { severity: 9 }), e("medication", { name: "Zolmitriptan" }), e("nap", { minutes: 180 })] },
  { say: "headache day 3 now still a 5 on the right side ibuprofen not touching it", expect: [e("headache", { severity: 5, location: ["temple-r"] })] },
  { say: "woke with a headache 4 gone by lunchtime after two paracetamol and a coffee", expect: [e("headache", { severity: 4 }), e("medication", { name: "Paracetamol" }), e("drink", { type: "coffee" })] },
  { say: "pressure behind both eyes headache 6 screens making it worse", expect: [e("headache", { severity: 6 })] },
  { say: "stood up blacked out for a second heart racing 7 drank a pint of water with electrolytes", expect: [e("symptom", {}), e("symptom", { symptoms: ["palpitations"], severity: 7 }), e("drink", { type: "electrolytes", amount: 568 })] },
  { say: "had some electrolytes after my walk", expect: [e("drink", { type: "electrolytes", amount: 250 })] },
  { say: "took my electrolytes", expect: [e("drink", { type: "electrolytes" })] },
  { say: "took an electrolyte tablet", expect: [e("medication", { kind: "supplement" })] },
  { say: "legs went to jelly in the queue dizzy 6 had to sit on the floor", expect: [e("symptom", { symptoms: ["dizziness"], severity: 6 })] },
  { say: "period day 4 light now cramps gone energy 5", expect: [e("period", { flow: "light" }), e("energy", { energy: 5 })] },
  { say: "flooded through my pad twice period really heavy big clots pain 8 took tranexamic acid", expect: [e("period", { flow: "flooding", clots: "large", pain: 8 }), e("medication", { name: "Tranexamic Acid" })] },
  { say: "hot flushes 5 times today and night sweats slept 4 hours", expect: [e("symptom", { symptoms: ["hot-flushes", "night-sweats"] }), e("sleep", { hours: 4 })] },
  { say: "burning when i wee and going every half hour", expect: [e("bladder", { kind: "wee" })] },
  { say: "leaked on the trampoline with the kids and again when i coughed", expect: [e("bladder", { kind: "leak" })] },
  { say: "hands wont open this morning stiff 7 swollen knuckles took my methotrexate yesterday", expect: [e("pain", { location: ["hand-l", "hand-r"], severity: 7 }), e("medication", { name: "Methotrexate" })] },
  { say: "left ankle rolled again swollen 5 right knee popped out 6", expect: [e("pain", { location: ["foot-l"], severity: 5, swelling: true }), e("pain", { location: ["knee-r"], severity: 6 })] },
  { say: "sciatica down my right leg 8 cant sit took naproxen and used a heat pad", expect: [e("pain", { location: ["thigh-r"], severity: 8 }), e("medication", { name: "Naproxen" })] },
  { say: "jaw ache and neck stiff 4 stressed 7", expect: [e("pain", { severity: 4 }), e("mood", { stress: 7 })] },
  { say: "chest pain when i breathe in 5 rang 111", expect: [e("symptom", { symptoms: ["chest-pain"], severity: 5 })] },
];

/** Talking to it like a person. */
const CHATTY: Case[] = [
  { say: "hiya can you log that i slept 7 hours and had a coffee", expect: [e("sleep", { hours: 7 }), e("drink", { type: "coffee" })] },
  { say: "please add a headache 6 and paracetamol", expect: [e("headache", { severity: 6 }), e("medication", { name: "Paracetamol" })] },
  { say: "put down two teas and a biscuit", expect: [e("drink", { type: "tea", count: 2 }), e("food", { contains: ["gluten"] })] },
  { say: "log energy 4 mood 6 pain 5 in my neck", expect: [e("energy", { energy: 4 }), e("mood", { mood: 6 }), e("pain", { location: ["neck"], severity: 5 })] },
  { say: "i want to log a nap 45 minutes", expect: [e("nap", { minutes: 45 })] },
  { say: "record that i took my sertraline at 9am", expect: [e("medication", { name: "Sertraline" }, { at: "09:00" })] },
  { say: "can you put that my back is a 7 today", expect: [e("pain", { location: ["lower-back"], severity: 7 })] },
  { say: "add 500ml of water", expect: [e("drink", { type: "water", amount: 500 })] },
  { say: "note to self bloating started after the milkshake about a 5", expect: [e("symptom", { symptoms: ["bloating"], severity: 5 })] },
  { say: "so um the doctor rang this morning and my iron is low anyway im exhausted energy a 2", expect: [e("energy", { energy: 2 })] },
  { say: "sorry its long but slept 5 hours woke up with neck pain 6 had a bath took paracetamol felt better then had eggs for breakfast", expect: [e("sleep", { hours: 5 }), e("pain", { location: ["neck"], severity: 6 }), e("medication", { name: "Paracetamol" }), e("food", { meal: "breakfast", contains: ["eggs"] })] },
  { say: "its been one of those days headache 5 stress 8 kids screaming had a large wine", expect: [e("headache", { severity: 5 }), e("mood", { stress: 8 }), e("drink", { type: "alcohol" })] },
];

/** The worst typing: thumbs, tremor, brain fog, no spaces where there should be. */
const WORST_TYPING: Case[] = [
  { say: "slep 6hrs hedache 5 tuk 2 paracetemol", expect: [e("sleep", { hours: 6 }), e("headache", { severity: 5 }), e("medication", { name: "Paracetamol" })] },
  { say: "tierd agen enrgy 3 mod 4", expect: [e("energy", { energy: 3 }), e("mood", { mood: 4 })] },
  { say: "bak pain 7 an nek pain 5", expect: [e("pain", { location: ["lower-back"], severity: 7 }), e("pain", { location: ["neck"], severity: 5 })] },
  { say: "hadd 2 cofees an a glas of watter", expect: [e("drink", { type: "coffee", count: 2 }), e("drink", { type: "water" })] },
  { say: "slept ok 7hrs,had toast,energy5", expect: [e("sleep", { hours: 7 }), e("food", { contains: ["gluten"] }), e("energy", { energy: 5 })] },
  { say: "stomch cramsp 6 loos poo", expect: [e("pain", { location: ["tummy-upper"], severity: 6 }), e("bowel", { bristol: 6 })] },
  { say: "feelin sik 4 dizy 5", expect: [e("symptom", { symptoms: ["nausea"], severity: 4 }), e("symptom", { symptoms: ["dizziness"], severity: 5 })] },
  { say: "naped 1hr afta lunch", expect: [e("nap", { minutes: 60 })] },
  { say: "peroid hevy today crampz 7", expect: [e("period", { flow: "heavy", pain: 7 })] },
  { say: "migrane started 2pm its an 8 tok sumatriptan", expect: [e("headache", { severity: 8 }), e("medication", { name: "Sumatriptan" })] },
  { say: "head ache 6 all day", expect: [e("headache", { severity: 6 })] },
  { say: "head ache and tooth ache 4", expect: [e("headache", {})] },
  { say: "nockered. slept 4hr. kneees 6", expect: [e("energy", { energy: 1 }), e("sleep", { hours: 4 }), e("pain", { location: ["knee-l", "knee-r"], severity: 6 })] },
  { say: "tok my tablits this mornin", expect: [e("medication", {}, { missing: ["name"] })] },
  { say: "ive got a hedache an feel sik lites hurt 7", expect: [e("headache", {}), e("symptom", {})] },
  { say: "sleep 6 mood 5 energy 4 pain 3", expect: [e("sleep", {}), e("mood", { mood: 5 }), e("energy", { energy: 4 }), e("pain", { severity: 3 })] },
];

/** More second-language English, from different first languages. */
const MORE_SECOND_LANGUAGE: Case[] = [
  { say: "today i have strong headache since the morning is 7", expect: [e("headache", { severity: 7 })] },
  { say: "my leg pain me too much 8", expect: [e("pain", { severity: 8 })] },
  { say: "i no sleep good only 3 hour", expect: [e("sleep", { hours: 3 })] },
  { say: "i did take two tablet of paracetamol before one hour", expect: [e("medication", { name: "Paracetamol" })] },
  { say: "i feel tired very much energy 2", expect: [e("energy", { energy: 2 })] },
  { say: "after i eat rice my belly become big bloated 6", expect: [e("food", {}), e("symptom", { symptoms: ["bloating"], severity: 6 })] },
  { say: "it pain me in the chest and i cannot breath well 5", expect: [e("pain", {})] },
  { say: "i woke up three time in the night slept 5 hour", expect: [e("sleep", { wakings: 3, hours: 5 })] },
  { say: "yesterday was having fever and vomiting", expect: [e("symptom", {})] },
  { say: "i drank coffee two cup and water one litre", expect: [e("drink", { type: "coffee", count: 2 }), e("drink", { type: "water", amount: 1000 })] },
  { say: "head is paining 6 i took one ibuprofen", expect: [e("headache", { severity: 6 }), e("medication", { name: "Ibuprofen" })] },
  { say: "my both knees paining since two days 7", expect: [e("pain", { location: ["knee-l", "knee-r"], severity: 7 })] },
];

/** Times said in the middle of a long dump belong to their own part only. */
const TIMES: Case[] = [
  { say: "took my levothyroxine at 7am then slept till 9 had eggs for breakfast energy 6 went for a walk headache 3", expect: [e("medication", { name: "Levothyroxine" }, { at: "07:00" }), e("sleep", { waketime: "09:00" }), e("food", { meal: "breakfast" }), e("energy", { energy: 6 }), e("headache", { severity: 3 })] },
  { say: "headache started at 10am about a 5 by 2pm it was a 7 took naproxen", expect: [e("headache", {}, { at: "10:00" }), e("medication", { name: "Naproxen" })] },
  { say: "paracetamol at 9am and again at 1pm", expect: [e("medication", { name: "Paracetamol" }, { at: "09:00" }), e("medication", { name: "Paracetamol" }, { at: "13:00" })] },
  { say: "napped at 11am for half an hour and at 2pm for an hour", expect: [e("nap", { minutes: 30 }, { at: "11:00" }), e("nap", { minutes: 60 }, { at: "14:00" })] },
  { say: "yesterday slept 5 hours headache 6 took ibuprofen", expect: [e("sleep", { hours: 5 }), e("headache", { severity: 6 }, { at: "12:00" }), e("medication", { name: "Ibuprofen" }, { at: "12:00" })] },
  { say: "last night had a takeaway pizza and two beers this morning feel sick 5", expect: [e("food", { contains: ["gluten", "fatty"] }), e("drink", { type: "alcohol", count: 2 }), e("symptom", { symptoms: ["nausea"], severity: 5 }, { at: "09:00" })] },
  { say: "about an hour ago took co-codamol for my back its a 7", expect: [e("medication", { name: "Co-codamol" }, { at: "14:30" }), e("pain", { location: ["lower-back"], severity: 7 })] },
];

/** More that must not be logged, on its own or tucked inside something that must. */
const MORE_NEGATIVES: Case[] = [
  { say: "i dont have a headache i have neck pain 5", expect: [e("pain", { location: ["neck"], severity: 5 })] },
  { say: "wasnt able to nap", expect: [] },
  { say: "my gp thinks i should try amitriptyline", expect: [] },
  { say: "gave the dog his tablets", expect: [] },
  { say: "my son was sick in the night so slept 3 hours", expect: [e("sleep", { hours: 3 })] },
  { say: "read an article about migraines and coffee", expect: [] },
  { say: "havent slept havent eaten", expect: [e("sleep", {})] },
  { say: "did not take paracetamol today", expect: [] },
  { say: "if i have coffee i get a headache", expect: [] },
  { say: "last week was terrible but today is fine", expect: [] },
  { say: "picking up my naproxen from the chemist later", expect: [] },
  { say: "im not tired im not in pain im just bored", expect: [] },
  { say: "without coffee i get a headache", expect: [] },
  { say: "nothing to log today", expect: [] },
  { say: "my friend with endo has terrible cramps", expect: [] },
  { say: "wish i could sleep", expect: [] },
  { say: "used to get migraines every week", expect: [] },
  { say: "back at work today", expect: [] },
  { say: "on the other hand it could be worse", expect: [] },
  { say: "made a coffee for my husband", expect: [] },
];

export const BRAINDUMP_2: Case[] = [...FATIGUE, ...GUT, ...CONDITIONS, ...CHATTY, ...WORST_TYPING, ...MORE_SECOND_LANGUAGE, ...TIMES, ...MORE_NEGATIVES];
