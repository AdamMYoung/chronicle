/**
 * Brain dumps: what people really say when they press the button and talk.
 * Several diaries at once, run-ons with no punctuation, typos, text speak,
 * dialect, second-language English, corrections, asides and rambling.
 * These are the ones the parser is tuned against (cases.braindump.holdout.ts
 * is the set it is not). `values` only lists what was plainly said.
 */
import type { Case } from "./cases";
import { e } from "./cases";

/** Run-on speech, the way a recogniser returns it: lower case, no commas or full stops. */
const RUN_ON: Case[] = [
  { say: "slept 5 hours woke up with a headache about a 6 took two paracetamol had a coffee and some toast", expect: [e("sleep", { hours: 5 }), e("headache", { severity: 6, medClass: ["simple"] }), e("medication", { name: "Paracetamol" }), e("drink", { type: "coffee" }), e("food", { contains: ["gluten"] })] },
  { say: "bad night only 4 hours sleep energy is a 2 back pain is a 7 took my gabapentin", expect: [e("sleep", { hours: 4, quality: 3 }), e("energy", { energy: 2 }), e("pain", { location: ["lower-back"], severity: 7 }), e("medication", { name: "Gabapentin" })] },
  { say: "had a nap for an hour woke up feeling sick about a 5 had some water", expect: [e("nap", { minutes: 60 }), e("symptom", { symptoms: ["nausea"], severity: 5 }), e("drink", { type: "water" })] },
  { say: "knee pain left side about a 6 took ibuprofen had a cup of tea energy about a 4", expect: [e("pain", { location: ["knee-l"], severity: 6 }), e("medication", { name: "Ibuprofen" }), e("drink", { type: "tea" }), e("energy", { energy: 4 })] },
  { say: "mood is a 4 energy is a 3 slept 6 hours", expect: [e("mood", { mood: 4 }), e("energy", { energy: 3 }), e("sleep", { hours: 6 })] },
  { say: "mood 4 energy 3 pain 6 in my lower back slept 7 hours", expect: [e("mood", { mood: 4 }), e("energy", { energy: 3 }), e("pain", { location: ["lower-back"], severity: 6 }), e("sleep", { hours: 7 })] },
  { say: "two coffees a tea and three glasses of water today", expect: [e("drink", { type: "coffee", count: 2 }), e("drink", { type: "tea" }), e("drink", { type: "water", count: 3 })] },
  { say: "dizzy when i got up about a 5 heart racing about a 6 had a big glass of water", expect: [e("symptom", { symptoms: ["dizziness"], severity: 5 }), e("symptom", { symptoms: ["palpitations"], severity: 6 }), e("drink", { type: "water" })] },
  { say: "headache since this morning about a 4 neck is stiff had a paracetamol at 11am", expect: [e("headache", { severity: 4 }), e("pain", { location: ["neck"], character: ["stiffness"] }), e("medication", { name: "Paracetamol" }, { at: "11:00" })] },
  { say: "bloated after lunch about a 6 had a cheese sandwich and a can of coke", expect: [e("symptom", { symptoms: ["bloating"], severity: 6 }), e("food", { contains: ["gluten", "dairy"] }), e("drink", { type: "fizzy" })] },
  { say: "right hip is an 8 left hip is a 5 took co-codamol went back to bed", expect: [e("pain", { location: ["hip-r"], severity: 8 }), e("pain", { location: ["hip-l"], severity: 5 }), e("medication", { name: "Co-codamol" })] },
  { say: "went to the loo twice this morning both type 6 tummy cramps about a 5", expect: [e("bowel", { bristol: 6 }), e("pain", { location: ["tummy-lower"], severity: 5 })] },
  { say: "period started today heavy flow cramps about a 7 took naproxen", expect: [e("period", { flow: "heavy", pain: 7 }), e("medication", { name: "Naproxen" })] },
  { say: "saw the gp this morning she gave me amitriptyline feeling hopeful mood about a 7", expect: [e("appointment", { kind: "gp" }), e("mood", { mood: 7 })] },
  { say: "energy crashed after the school run about a 2 napped 90 minutes", expect: [e("energy", { energy: 2, crash: "moderate" }), e("nap", { minutes: 90 })] },
  { say: "slept 8 hours feel refreshed had eggs on toast for breakfast and an orange juice", expect: [e("sleep", { hours: 8, refreshed: "yes" }), e("food", { meal: "breakfast", contains: ["gluten", "eggs"] }), e("drink", { type: "squash" })] },
  { say: "migraine on the right side 9 out of 10 been sick twice took rizatriptan lying in the dark", expect: [e("headache", { severity: 9, location: ["temple-r"], medClass: ["triptan"] }), e("symptom", { symptoms: ["vomiting"] }), e("medication", { name: "Rizatriptan" })] },
  { say: "fingers are swollen and sore about a 5 on both hands took prednisolone", expect: [e("pain", { location: ["hand-l", "hand-r"], severity: 5, swelling: true }), e("medication", { name: "Prednisolone" })] },
  { say: "stomach is a 6 been sick once cant keep water down", expect: [e("pain", { location: ["tummy-upper"], severity: 6 }), e("symptom", { symptoms: ["vomiting"] })] },
  { say: "wee was 300 ml then 200 ml and a small leak when i coughed", expect: [e("bladder", { kind: "wee", volume: 300 }), e("bladder", { kind: "wee", volume: 200 }), e("bladder", { kind: "leak" })] },
  { say: "stress is an 8 mood is a 3 anxiety is a 7", expect: [e("mood", { stress: 8, mood: 3, anxiety: 7 })] },
  { say: "back is a 6 neck is a 4 knees are a 5", expect: [e("pain", { location: ["lower-back"], severity: 6 }), e("pain", { location: ["neck"], severity: 4 }), e("pain", { location: ["knee-l", "knee-r"], severity: 5 })] },
  { say: "took ibuprofen at 8am paracetamol at 12pm and codeine at 2pm", expect: [e("medication", { name: "Ibuprofen" }, { at: "08:00" }), e("medication", { name: "Paracetamol" }, { at: "12:00" }), e("medication", { name: "Codeine" }, { at: "14:00" })] },
  { say: "coffee at 8am another coffee at 10am and a tea at 2pm", expect: [e("drink", { type: "coffee" }, { at: "08:00" }), e("drink", { type: "coffee" }, { at: "10:00" }), e("drink", { type: "tea" }, { at: "14:00" })] },
  { say: "had porridge at 8am a banana at 11am and soup at 1pm", expect: [e("food", { items: "porridge" }, { at: "08:00" }), e("food", { contains: ["fruit"] }, { at: "11:00" }), e("food", {}, { at: "13:00" })] },
  { say: "sleep was bad 4 hours mood is low energy is low pain is bad", expect: [e("sleep", { hours: 4, quality: 3 }), e("mood", { mood: 3 }), e("energy", { energy: 3 }), e("pain", { severity: 7 })] },
  { say: "head is pounding 7 out of 10 light is hurting my eyes took two nurofen and a pint of water", expect: [e("headache", { severity: 7, medClass: ["simple"] }), e("symptom", { symptoms: ["light-sensitivity"] }), e("medication", { name: "Ibuprofen" }), e("drink", { type: "water", amount: 568 })] },
  { say: "really foggy today about a 7 cant think straight tired as well energy a 3", expect: [e("symptom", { symptoms: ["brain-fog"], severity: 7 }), e("energy", { energy: 3 })] },
  { say: "joints are sore today 5 out of 10 took methotrexate last night feel a bit sick with it", expect: [e("pain", { location: ["joints"], severity: 5 }), e("medication", { name: "Methotrexate" }), e("symptom", { symptoms: ["nausea"] })] },
  { say: "napped 20 minutes at 1pm had a coffee after energy went up to a 6", expect: [e("nap", { minutes: 20 }, { at: "13:00" }), e("drink", { type: "coffee" }), e("energy", { energy: 6 })] },
  { say: "loose poo at 7am and again at 9am and again at 11am", expect: [e("bowel", { bristol: 6 }, { at: "07:00" }), e("bowel", { bristol: 6 }, { at: "09:00" }), e("bowel", { bristol: 6 }, { at: "11:00" })] },
  { say: "woke up at 6 went to bed at 11 slept ok", expect: [e("sleep", { waketime: "06:00", bedtime: "23:00", hours: 7 })] },
  { say: "calves cramping in the night about a 6 slept 5 hours", expect: [e("pain", { location: ["calf-l", "calf-r"], severity: 6, character: ["cramping"] }), e("sleep", { hours: 5 })] },
  { say: "short of breath going up the stairs about a 4 chest feels tight", expect: [e("symptom", { symptoms: ["breathlessness"], severity: 4 }), e("symptom", { symptoms: ["chest-pain"] })] },
];

/** Fillers, asides, and one thing leading to another. */
const RAMBLING: Case[] = [
  { say: "um ok so today i um had a headache pretty much all day id say about a 5 and er i took some ibuprofen for it", expect: [e("headache", { severity: 5 }), e("medication", { name: "Ibuprofen" })] },
  { say: "right where do i start slept terribly like 3 hours maybe and my backs in bits 8 out of 10", expect: [e("sleep", { hours: 3, quality: 2 }), e("pain", { location: ["lower-back"], severity: 8 })] },
  { say: "ok so basically i had like two coffees this morning and then i felt really jittery and my heart was racing", expect: [e("drink", { type: "coffee", count: 2 }), e("symptom", { symptoms: ["palpitations"] })] },
  { say: "yeah so not a great day to be honest i mean i slept ok about 7 hours but i just feel wiped out you know", expect: [e("recap", {}), e("sleep", { hours: 7 }), e("energy", { energy: 1 })] },
  { say: "so i went out for lunch with my friend had a burger and chips and a pint of lager and now im really bloated like an 8", expect: [e("food", { contains: ["fatty"] }), e("drink", { type: "alcohol", amount: 568 }), e("symptom", { symptoms: ["bloating"], severity: 8 })] },
  { say: "i dont know if this matters but ive been getting pins and needles in my feet its not bad maybe a 2", expect: [e("symptom", { symptoms: ["numbness-tingling"], severity: 2 })] },
  { say: "oh and i forgot to say i had a nap about 40 minutes and a cup of tea", expect: [e("nap", { minutes: 40 }), e("drink", { type: "tea" })] },
  { say: "erm let me think i took my omeprazole this morning and my vitamin d and then paracetamol at lunch", expect: [e("medication", { name: "Omeprazole" }), e("medication", { name: "Vitamin D" }), e("medication", { name: "Paracetamol" })] },
  { say: "the pain in my shoulder the right one is still there about a 5 same as yesterday", expect: [e("pain", { location: ["shoulder-r"], severity: 5 })] },
  { say: "honestly just so tired i could sleep all day energy like a 1 or 2", expect: [e("energy", {})] },
  { say: "had one of my heads again behind the eyes about a 6 had to lie down took a sumatriptan", expect: [e("medication", { name: "Sumatriptan" })], note: "'one of my heads' is asked nothing about, the medicine still lands" },
  { say: "well i was up and down all night for a wee so ive had about 4 hours sleep and im dead on my feet", expect: [e("bladder", { kind: "wee" }), e("sleep", { hours: 4 }), e("energy", { energy: 1 })] },
  { say: "i mean its not the worst day mood is maybe a 6 energy maybe a 5 bit of a sore throat", expect: [e("recap", {}), e("mood", { mood: 6 }), e("energy", { energy: 5 })] },
  { say: "so the hospital rang and ive got an mri next month anyway today my leg pain is a 7 down the left side", expect: [e("pain", { severity: 7 })] },
  { say: "just popped a co-codamol because my hip the left one is screaming at me 8 out of 10", expect: [e("medication", { name: "Co-codamol" }), e("pain", { location: ["hip-l"], severity: 8 })] },
  { say: "anyway long story short i was sick twice after dinner and my tummy is still sore about a 4", expect: [e("symptom", { symptoms: ["vomiting"] }), e("pain", { location: ["tummy-lower"], severity: 4 })] },
  { say: "do you know what ive actually had a good day energy was a 7 and i only needed one nap for 20 minutes", expect: [e("recap", { overall: 7 }), e("energy", { energy: 7 }), e("nap", { minutes: 20 })] },
  { say: "im not sure what set it off but my hands have been numb since about lunchtime id give it a 4", expect: [e("symptom", { symptoms: ["numbness-tingling"], severity: 4 })] },
  { say: "sorry im rambling basically pain 6 back and energy 3", expect: [e("pain", { location: ["lower-back"], severity: 6 }), e("energy", { energy: 3 })] },
  { say: "i think its the weather but every joint hurts today like a 7 and im so stiff", expect: [e("pain", { location: ["joints"], severity: 7 })] },
];

/** Changing your mind half way. The last thing said is the one that counts. */
const CORRECTIONS: Case[] = [
  { say: "headache about a 4 no sorry a 6", expect: [e("headache", { severity: 6 })] },
  { say: "slept 5 hours actually it was more like 6", expect: [e("sleep", { hours: 6 })] },
  { say: "had two coffees no three coffees this morning", expect: [e("drink", { type: "coffee", count: 3 })] },
  { say: "took ibuprofen no i mean paracetamol", expect: [e("medication", { name: "Paracetamol" })] },
  { say: "my left knee sorry my right knee hurts about a 5", expect: [e("pain", { location: ["knee-r"], severity: 5 })] },
  { say: "energy is a 5 actually no make that a 3", expect: [e("energy", { energy: 3 })] },
  { say: "napped for 20 minutes well more like 40 minutes", expect: [e("nap", { minutes: 40 })] },
  { say: "back pain 7 out of 10 wait no 8 out of 10 and took tramadol", expect: [e("pain", { location: ["lower-back"], severity: 8 }), e("medication", { name: "Tramadol" })] },
  { say: "mood was a 6 or maybe a 5", expect: [e("mood", {})], note: "either is fair" },
  { say: "slept 7 hours i mean 6 hours and woke up twice", expect: [e("sleep", { hours: 6, wakings: 2 })] },
];

/** Misspelt, as typed on a phone with sore hands or brain fog. */
const TYPOS: Case[] = [
  { say: "slpt 6 hrs bad headach 7", expect: [e("sleep", { hours: 6 }), e("headache", { severity: 7 })] },
  { say: "hedache all day abt a 5 tok paracetomol", expect: [e("headache", { severity: 5 }), e("medication", { name: "Paracetamol" })] },
  { say: "feeling realy tierd today energy abot 3", expect: [e("energy", { energy: 3 })] },
  { say: "stomache ache 6/10 after eatting pasta", expect: [e("pain", { location: ["tummy-upper"], severity: 6 }), e("food", { contains: ["gluten"] })] },
  { say: "diarrhea x3 this morning and felling sick", expect: [e("symptom", {})] },
  { say: "had diahorrea this morning took immodium", expect: [e("symptom", { symptoms: ["diarrhoea"] }), e("medication", { name: "Imodium" })] },
  { say: "migrain 8/10 took sumatriptin feel nausious", expect: [e("headache", { severity: 8 }), e("medication", { name: "Sumatriptan" }), e("symptom", { symptoms: ["nausea"] })] },
  { say: "neck an sholder pain 5", expect: [e("pain", { severity: 5 })] },
  { say: "took gabapentn an amitriptylin last nite", expect: [e("medication", { name: "Gabapentin" }), e("medication", { name: "Amitriptyline" })] },
  { say: "dizy agian about a 4", expect: [e("symptom", { symptoms: ["dizziness"], severity: 4 })] },
  { say: "exausted. energy 1. naped 2 hours", expect: [e("energy", { energy: 1 }), e("nap", { minutes: 120 })] },
  { say: "consipated and bloted", expect: [e("symptom", {}), e("symptom", {})] },
  { say: "lower bakc pain 6 out of 10", expect: [e("pain", { severity: 6 })] },
  { say: "slept 7hours. coffe x2. toast 4 breakfast", expect: [e("sleep", { hours: 7 }), e("drink", { type: "coffee", count: 2 }), e("food", { meal: "breakfast" })] },
  { say: "anxeity 7 mood 4", expect: [e("mood", { anxiety: 7, mood: 4 })] },
  { say: "tummy ake 5 been to the toliet 4 times all watery", expect: [e("pain", { location: ["tummy-lower"], severity: 5 }), e("bowel", { bristol: 7 })] },
  { say: "sleept 5hrs, wok up 3 times, tired", expect: [e("sleep", { hours: 5, wakings: 3 }), e("energy", { energy: 3 })] },
  { say: "my knee hurst its a 6 the left 1", expect: [e("pain", { location: ["knee-l"], severity: 6 })] },
  { say: "palpatations and dizzyness 6", expect: [e("symptom", {}), e("symptom", { severity: 6 })] },
  { say: "perod started heavey flow", expect: [e("period", { flow: "heavy" })] },
  { say: "brian fog bad today 7 out of 10", expect: [e("symptom", { symptoms: ["brain-fog"], severity: 7 })] },
  { say: "had sum toast an a cupa tea", expect: [e("food", { contains: ["gluten"] }), e("drink", { type: "tea" })] },
  { say: "naseous all mornin 5", expect: [e("symptom", { symptoms: ["nausea"], severity: 5 })] },
  { say: "drank 2 litters of water 2day", expect: [e("drink", { type: "water", amount: 2000 })] },
  { say: "slept 6.5hrs mood 6 enegry 5", expect: [e("sleep", { hours: 6.5 }), e("mood", { mood: 6 }), e("energy", { energy: 5 })] },
];

/** Text speak, no apostrophes, shorthand and note form. */
const SHORTHAND: Case[] = [
  { say: "slept 5h, energy 3/10, pain 6/10 lower back", expect: [e("sleep", { hours: 5 }), e("energy", { energy: 3 }), e("pain", { location: ["lower-back"], severity: 6 })] },
  { say: "sleep: 6 hours\nenergy: 4\nmood: 5\nheadache: 3", expect: [e("sleep", { hours: 6 }), e("energy", { energy: 4 }), e("mood", { mood: 5 }), e("headache", { severity: 3 })] },
  { say: "- 2 coffees\n- ibuprofen 400mg\n- nap 30 mins\n- knee pain (left) 5", expect: [e("drink", { type: "coffee", count: 2 }), e("medication", { name: "Ibuprofen", dose: "400mg" }), e("nap", { minutes: 30 }), e("pain", { location: ["knee-l"], severity: 5 })] },
  { say: "paracetamol 8am, ibuprofen 11am, paracetamol 2pm", expect: [e("medication", { name: "Paracetamol" }, { at: "08:00" }), e("medication", { name: "Ibuprofen" }, { at: "11:00" }), e("medication", { name: "Paracetamol" }, { at: "14:00" })] },
  { say: "headache 6/10. paracetamol x2. water 500ml", expect: [e("headache", { severity: 6 }), e("medication", { name: "Paracetamol" }), e("drink", { type: "water", amount: 500 })] },
  { say: "im rly tired 2day n my heads banging abt a 7", expect: [e("energy", { energy: 2 }), e("headache", { severity: 7 })] },
  { say: "cant sleep, 3hrs max, stressed 8/10", expect: [e("sleep", { hours: 3 }), e("mood", { stress: 8 })] },
  { say: "bp fine. dizzy 4/10 on standing. 2L water", expect: [e("symptom", { symptoms: ["dizziness"], severity: 4 }), e("drink", { type: "water", amount: 2000 })] },
  { say: "poo type 5 am, type 6 pm", expect: [e("bowel", { bristol: 5 }), e("bowel", { bristol: 6 })] },
  { say: "breakfast - toast. lunch - soup. dinner - chicken and rice", expect: [e("food", { meal: "breakfast" }), e("food", { meal: "lunch" }), e("food", { meal: "dinner" })] },
  { say: "nap 1pm 45min / energy 4 / mood 6", expect: [e("nap", { minutes: 45 }, { at: "13:00" }), e("energy", { energy: 4 }), e("mood", { mood: 6 })] },
  { say: "migraine 8/10 + nausea, took triptan", expect: [e("headache", { severity: 8 }), e("symptom", { symptoms: ["nausea"] }), e("medication", { name: "Triptan" })] },
  { say: "pain: hands 6, knees 5, back 7", expect: [e("pain", { location: ["hand-l", "hand-r"], severity: 6 }), e("pain", { location: ["knee-l", "knee-r"], severity: 5 }), e("pain", { location: ["lower-back"], severity: 7 })] },
  { say: "tea x3 coffee x1 water x4", expect: [e("drink", { type: "tea", count: 3 }), e("drink", { type: "coffee" }), e("drink", { type: "water", count: 4 })] },
  { say: "slept 7hrs woke 2x energy 5/10", expect: [e("sleep", { hours: 7, wakings: 2 }), e("energy", { energy: 5 })] },
  { say: "GP today. bloods booked. tired. headache 4", expect: [e("appointment", { kind: "gp" }), e("energy", { energy: 3 }), e("headache", { severity: 4 })] },
];

/** British dialect and everyday sayings. */
const EVERYDAY: Case[] = [
  { say: "im cream crackered had a kip for an hour this afternoon", expect: [e("energy", { energy: 1 }), e("nap", { minutes: 60 })] },
  { say: "me heads banging had a brew and a couple of paracetamol", expect: [e("headache", {}), e("drink", { type: "tea" }), e("medication", { name: "Paracetamol" })] },
  { say: "feeling rough as anything threw up this morning", expect: [e("symptom", { symptoms: ["vomiting"] })] },
  { say: "proper knackered today only got 4 hours kip", expect: [e("energy", { energy: 1 }), e("sleep", { hours: 4 })] },
  { say: "ive got the runs been on the loo all morning", expect: [e("bowel", { bristol: 7 })] },
  { say: "my backs gone again its a 9", expect: [e("pain", { location: ["lower-back"], severity: 9 })] },
  { say: "feeling a bit peaky and light headed about a 4", expect: [e("symptom", { symptoms: ["dizziness"], severity: 4 })] },
  { say: "gutted i missed the party pain was a 7 in my legs and i was wiped out", expect: [e("pain", { severity: 7 }), e("energy", { energy: 1 })] },
  { say: "had a chippy tea and a can of pop now ive got heartburn about a 4", expect: [e("symptom", { symptoms: ["reflux"], severity: 4 }), e("food", { meal: "dinner", contains: ["fatty"] }), e("drink", { type: "fizzy" })] },
  { say: "tossed and turned all night got about 3 hours", expect: [e("sleep", { hours: 3, quality: 3 })] },
  { say: "didnt get a wink of sleep last night", expect: [e("sleep", { hours: 0 })] },
  { say: "slept like a baby 9 hours feel great", expect: [e("sleep", { hours: 9, quality: 9 }), e("mood", { mood: 9 })] },
  { say: "my tummy is in knots and im dead anxious about a 7", expect: [e("mood", { anxiety: 7 })] },
  { say: "running on empty today energy a 1", expect: [e("energy", { energy: 1 })] },
  { say: "my knees are killing me about an 8", expect: [e("pain", { location: ["knee-l", "knee-r"], severity: 8 })] },
  { say: "feet like balloons and really sore 6", expect: [e("pain", { location: ["foot-l", "foot-r"], severity: 6 })] },
  { say: "head feels like its in a vice about a 7", expect: [e("headache", { severity: 7 })] },
  { say: "stomach's been dodgy all day about a 5", expect: [e("pain", { location: ["tummy-upper"], severity: 5 })] },
  { say: "nodded off on the sofa for half an hour after my dinner", expect: [e("nap", { minutes: 30 })] },
  { say: "bit fed up today mood about a 4", expect: [e("mood", { mood: 4 })] },
];

/** English as a second language: wrong tense, missing articles, other word order. */
const SECOND_LANGUAGE: Case[] = [
  { say: "i have pain in the back 7 from 10", expect: [e("pain", { location: ["lower-back"], severity: 7 })] },
  { say: "i sleep 5 hour last night not good", expect: [e("sleep", { hours: 5 })] },
  { say: "my head is hurt very much i take paracetamol two", expect: [e("headache", { severity: 9 }), e("medication", { name: "Paracetamol" })] },
  { say: "i am very tired since morning energy is 2", expect: [e("energy", { energy: 2 })] },
  { say: "i drink three coffee and one tea today", expect: [e("drink", { type: "coffee", count: 3 }), e("drink", { type: "tea" })] },
  { say: "i eat bread with cheese in the morning and after i have bloating 6", expect: [e("food", { contains: ["gluten", "dairy"] }), e("symptom", { symptoms: ["bloating"], severity: 6 })] },
  { say: "i was go to doctor today for my stomach", expect: [e("appointment", { kind: "gp" })] },
  { say: "the knee left is pain 6 and also the shoulder right 4", expect: [e("pain", { location: ["knee-l"], severity: 6 }), e("pain", { location: ["shoulder-r"], severity: 4 })] },
  { say: "i take the medicine ibuprofen at 9am because headache is strong 8", expect: [e("medication", { name: "Ibuprofen" }, { at: "09:00" }), e("headache", { severity: 8 })] },
  { say: "i have vomit two time and fever", expect: [e("symptom", {})] },
  { say: "make a nap of 30 minute after lunch", expect: [e("nap", { minutes: 30 })] },
  { say: "today i am feel sad mood is 3", expect: [e("mood", { mood: 3 })] },
  { say: "i drinked 1 litre water and slept 6 hour", expect: [e("drink", { type: "water", amount: 1000 }), e("sleep", { hours: 6 })] },
  { say: "my period is come today it is heavy and pain 6", expect: [e("period", { flow: "heavy", pain: 6 })] },
  { say: "the toilet i go 3 time today is like water", expect: [e("bowel", { bristol: 7 })] },
];

/** Things that did not happen, are about someone else, or are plans, mixed in with things that did. */
const MIXED_NEGATIVES: Case[] = [
  { say: "no headache today but my back is a 6", expect: [e("pain", { location: ["lower-back"], severity: 6 })] },
  { say: "didnt nap today energy ok about a 6", expect: [e("energy", { energy: 6 })] },
  { say: "no coffee today just 4 glasses of water", expect: [e("drink", { type: "water", count: 4 })] },
  { say: "havent taken any painkillers headache is a 5", expect: [e("headache", { severity: 5 })] },
  { say: "wasnt sick today but felt nauseous about a 3", expect: [e("symptom", { symptoms: ["nausea"], severity: 3 })] },
  { say: "my husband made me a coffee and i had some toast", expect: [e("drink", { type: "coffee" }), e("food", { contains: ["gluten"] })] },
  { say: "my daughter has a migraine and ive got a sore neck about a 4", expect: [e("pain", { location: ["neck"], severity: 4 })] },
  { say: "seeing the gp tomorrow about my knee its a 6 today the left one", expect: [e("pain", { location: ["knee-l"], severity: 6 })] },
  { say: "going to have a nap later slept 4 hours", expect: [e("sleep", { hours: 4 })] },
  { say: "i should drink more water only had one glass of water today", expect: [e("drink", { type: "water" })] },
  { say: "no pain no dizziness slept 8 hours", expect: [e("sleep", { hours: 8 })] },
  { say: "stopped taking the amitriptyline slept 7 hours", expect: [e("sleep", { hours: 7 })] },
  { say: "ran out of naproxen so just took paracetamol", expect: [e("medication", { name: "Paracetamol" })] },
  { say: "never had a headache like it 9 out of 10", expect: [e("headache", { severity: 9 })], note: "'never ... like it' is not a denial" },
  { say: "couldnt eat anything today felt too sick about a 7", expect: [e("symptom", { symptoms: ["nausea"], severity: 7 })] },
  { say: "missed my tablets last night woke up in pain 7 in my hips", expect: [e("pain", { location: ["hip-l", "hip-r"], severity: 7 })] },
  { say: "not dizzy today and no palpitations energy a 5", expect: [e("energy", { energy: 5 })] },
  { say: "i usually have two coffees but today i had one tea", expect: [e("drink", { type: "tea" })] },
  { say: "no period yet cramps about a 4", expect: [e("pain", { severity: 4, character: ["cramping"] })] },
  { say: "the kids had pizza i had soup for dinner", expect: [e("food", { meal: "dinner" })] },
];

/** Whole days in one go. */
const WHOLE_DAY: Case[] = [
  { say: "slept 6 hours woke up twice had toast for breakfast and a coffee took my mebeverine at 8am headache came on at 11am about a 5 took ibuprofen had soup for lunch napped for 40 minutes and now energy is about a 3", expect: [e("sleep", { hours: 6, wakings: 2 }), e("food", { meal: "breakfast", contains: ["gluten"] }), e("drink", { type: "coffee" }), e("medication", { name: "Mebeverine" }, { at: "08:00" }), e("headache", { severity: 5 }, { at: "11:00" }), e("medication", { name: "Ibuprofen" }), e("food", { meal: "lunch" }), e("nap", { minutes: 40 }), e("energy", { energy: 3 })] },
  { say: "So today. Slept badly, 5 hours. Had cereal for breakfast, felt sick after, about a 4. Went to the GP at 10am. Had a sandwich for lunch. Tummy pain about a 6 this afternoon. Took buscopan. Mood 4.", expect: [e("sleep", { hours: 5, quality: 3 }), e("food", { meal: "breakfast" }), e("symptom", { symptoms: ["nausea"], severity: 4 }), e("appointment", { kind: "gp" }, { at: "10:00" }), e("food", { meal: "lunch" }), e("pain", { location: ["tummy-lower"], severity: 6 }), e("medication", { name: "Buscopan" }), e("mood", { mood: 4 })] },
  { say: "ok brain dump 3 coffees 2 teas slept 4 hours pain in my hands 6 knees 7 took naproxen this morning napped twice 30 minutes each feeling low mood 3 energy 2", expect: [e("drink", { type: "coffee", count: 3 }), e("drink", { type: "tea", count: 2 }), e("sleep", { hours: 4 }), e("pain", { location: ["hand-l", "hand-r"], severity: 6 }), e("pain", { location: ["knee-l", "knee-r"], severity: 7 }), e("medication", { name: "Naproxen" }), e("nap", { minutes: 30 }), e("nap", { minutes: 30 }), e("mood", { mood: 3 }), e("energy", { energy: 2 })] },
  { say: "woke at 7 after about 8 hours sleep feeling good had yoghurt and fruit for breakfast walked the dog then got dizzy about a 4 so had a pint of water and lay down for a bit energy 5", expect: [e("sleep", { hours: 8, waketime: "07:00" }), e("mood", { mood: 7 }), e("food", { meal: "breakfast", contains: ["dairy", "fruit"] }), e("symptom", { symptoms: ["dizziness"], severity: 4 }), e("drink", { type: "water", amount: 568 }), e("energy", { energy: 5 })] },
  { say: "today was a rubbish day overall slept 5 hours back pain 7 all day took tramadol twice had no appetite just some soup for dinner", expect: [e("recap", { overall: 3 }), e("sleep", { hours: 5 }), e("pain", { location: ["lower-back"], severity: 7 }), e("medication", { name: "Tramadol" }), e("food", { meal: "dinner" })] },
  { say: "period day 1 medium flow cramps 6 took naproxen and had a hot water bottle on my tummy all day felt bloated and teary mood 4", expect: [e("period", { flow: "medium", pain: 6 }), e("medication", { name: "Naproxen" }), e("symptom", { symptoms: ["bloating"] }), e("mood", { mood: 4 })] },
  { say: "bowels bad today went 5 times all type 7 some blood on the paper cramps about a 7 took loperamide had toast and flat coke", expect: [e("bowel", { bristol: 7, blood: "paper" }), e("pain", { severity: 7 }), e("medication", { name: "Loperamide" }), e("food", { contains: ["gluten"] }), e("drink", { type: "fizzy" })] },
  { say: "bed at 10 up at 6 so 8 hours but woke up 6 times stiff all over about a 6 took paracetamol had porridge for breakfast energy 3 brain fog 6", expect: [e("sleep", { hours: 8, wakings: 6, bedtime: "22:00", waketime: "06:00" }), e("pain", { location: ["all-over"], severity: 6 }), e("medication", { name: "Paracetamol" }), e("food", { meal: "breakfast" }), e("energy", { energy: 3 }), e("symptom", { symptoms: ["brain-fog"], severity: 6 })] },
  { say: "tired tired tired slept 10 hours still tired napped another hour energy 2 mood 5 no pain", expect: [e("energy", { energy: 2 }), e("sleep", { hours: 10 }), e("nap", { minutes: 60 }), e("mood", { mood: 5 })] },
  { say: "had a wee at 7am 300 ml another at 10am 250 ml two coffees and a leak on the way home", expect: [e("bladder", { kind: "wee", volume: 300 }, { at: "07:00" }), e("bladder", { kind: "wee", volume: 250 }, { at: "10:00" }), e("drink", { type: "coffee", count: 2 }), e("bladder", { kind: "leak" })] },
  { say: "ate too much last night curry and naan and three beers slept 5 hours heartburn 6 all night took omeprazole this morning and gaviscon", expect: [e("food", { contains: ["spicy", "gluten"] }), e("drink", { type: "alcohol", count: 3 }), e("sleep", { hours: 5 }), e("symptom", { symptoms: ["reflux"], severity: 6 }), e("medication", { name: "Omeprazole" }), e("medication", { name: "Gaviscon" })] },
  { say: "pretty good day slept 7 and a half hours no headache had a salad for lunch did a bit of gardening knees a bit sore after maybe a 3 energy 7 mood 8", expect: [e("recap", { overall: 7 }), e("sleep", { hours: 7.5 }), e("food", { meal: "lunch" }), e("pain", { location: ["knee-l", "knee-r"], severity: 3 }), e("energy", { energy: 7 }), e("mood", { mood: 8 })] },
];

/** Every number form and every diary in short pairs, so a break in one shows up by name. */
const PAIRS: Case[] = [
  { say: "headache six took aspirin", expect: [e("headache", { severity: 6, medClass: ["simple"] }), e("medication", { name: "Aspirin" })] },
  { say: "back pain seven out of ten slept five hours", expect: [e("pain", { location: ["lower-back"], severity: 7 }), e("sleep", { hours: 5 })] },
  { say: "slept eight hours energy seven", expect: [e("sleep", { hours: 8 }), e("energy", { energy: 7 })] },
  { say: "napped an hour mood six", expect: [e("nap", { minutes: 60 }), e("mood", { mood: 6 })] },
  { say: "nausea four had some ginger tea", expect: [e("symptom", { symptoms: ["nausea"], severity: 4 }), e("drink", { type: "herbal" })] },
  { say: "type 4 poo and a wee", expect: [e("bowel", { bristol: 4 }), e("bladder", { kind: "wee" })] },
  { say: "saw the nurse today blood test done energy four", expect: [e("appointment", {}), e("energy", { energy: 4 })] },
  { say: "light period today mood five", expect: [e("period", { flow: "light" }), e("mood", { mood: 5 })] },
  { say: "energy three brain fog eight", expect: [e("energy", { energy: 3 }), e("symptom", { symptoms: ["brain-fog"], severity: 8 })] },
  { say: "had pizza for dinner heartburn seven", expect: [e("food", { meal: "dinner" }), e("symptom", { symptoms: ["reflux"], severity: 7 })] },
  { say: "took magnesium slept nine hours", expect: [e("medication", { name: "Magnesium" }), e("sleep", { hours: 9 })] },
  { say: "neck pain five headache four", expect: [e("pain", { location: ["neck"], severity: 5 }), e("headache", { severity: 4 })] },
  { say: "headache four neck pain five", expect: [e("headache", { severity: 4 }), e("pain", { location: ["neck"], severity: 5 })] },
  { say: "stress nine slept three hours", expect: [e("mood", { stress: 9 }), e("sleep", { hours: 3 })] },
  { say: "hot flushes all night slept four hours", expect: [e("symptom", { symptoms: ["hot-flushes"] }), e("sleep", { hours: 4 })] },
  { say: "itchy rash on my arms about a five took cetirizine", expect: [e("symptom", { symptoms: ["rash"], severity: 5 }), e("medication", { name: "Cetirizine" })] },
  { say: "feeling calm mood eight had a chamomile tea", expect: [e("mood", { mood: 8 }), e("drink", { type: "herbal" })] },
  { say: "ankles swollen and achy six took my tablets", expect: [e("pain", { location: ["foot-l", "foot-r"], severity: 6, swelling: true }), e("medication", {}, { missing: ["name"] })] },
  { say: "took sertraline and propranolol anxiety five", expect: [e("medication", { name: "Sertraline" }), e("medication", { name: "Propranolol" }), e("mood", { anxiety: 5 })] },
  { say: "took citalopram 20mg this morning mood 5", expect: [e("medication", { name: "Citalopram", dose: "20mg" }), e("mood", { mood: 5 })] },
  { say: "took duloxetine 60mg and folic acid", expect: [e("medication", { name: "Duloxetine", dose: "60mg" }), e("medication", { name: "Folic Acid" })] },
  { say: "used my inhaler twice breathless about a 5", expect: [e("medication", { name: "Inhaler" }), e("symptom", { symptoms: ["breathlessness"], severity: 5 })] },
];

/** Long talk with nothing in it to log. */
const NOTHING: Case[] = [
  { say: "went to the shops then picked the kids up and made dinner for everyone", expect: [] },
  { say: "watched the football had a nice chat with my sister and cleaned the kitchen", expect: [] },
  { say: "i need to book a blood test and order my repeat prescription", expect: [] },
  { say: "remind me to take my iron tablets later", expect: [] },
  { say: "how do i use this thing is it recording", expect: [] },
  { say: "testing testing one two three", expect: [] },
  { say: "the cat was sick on the carpet", expect: [] },
  { say: "my dad has a bad back and my mum has diabetes", expect: [] },
  { say: "no pain no headache no nausea nothing to report", expect: [] },
  { say: "should i take ibuprofen or paracetamol", expect: [], note: "a question, and never one for Chronicle to answer" },
  { say: "it took ages to get to work and i had a meeting at 10", expect: [] },
  { say: "need to buy milk bread and coffee", expect: [] },
  { say: "i work back to back shifts on the left hand side of the building", expect: [] },
  { say: "id like to try cutting down on tea and wine", expect: [] },
  { say: "theres 7 of us coming for dinner on sunday", expect: [] },
];

export const BRAINDUMP: Case[] = [
  ...RUN_ON, ...RAMBLING, ...CORRECTIONS, ...TYPOS, ...SHORTHAND, ...EVERYDAY, ...SECOND_LANGUAGE, ...MIXED_NEGATIVES, ...WHOLE_DAY, ...PAIRS, ...NOTHING,
];
