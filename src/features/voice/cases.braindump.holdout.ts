/**
 * Held-out brain dumps: long, messy, several diaries at once, written before the
 * parser was changed to cope with them. Same rules as cases.holdout.ts: never
 * change the parser to make one of these pass. Copy it into cases.braindump.ts
 * and fix it there if it keeps failing.
 */
import type { Case } from "./cases";
import { e } from "./cases";

export const BRAINDUMP_HOLDOUT: Case[] = [
  // ----- Morning after a bad night -----
  { say: "right so last night was awful i got maybe 4 hours sleep woke up 5 times and now ive got a stinking headache like a 7 had two paracetamol about an hour ago and a coffee", expect: [e("sleep", { hours: 4, wakings: 5 }), e("headache", { severity: 7 }), e("medication", { name: "Paracetamol" }), e("drink", { type: "coffee" })] },
  { say: "didnt sleep great maybe 5 hrs back is killing me 8 out of 10 took cocodamol and had a brew", expect: [e("sleep", { hours: 5 }), e("pain", { location: ["lower-back"], severity: 8 }), e("medication", { name: "Co-codamol" }), e("drink", { type: "tea" })] },
  { say: "morning slept 7 hours woke up twice feel ok energy about a 6 had porridge for breakfast and took my omeprazole", expect: [e("sleep", { hours: 7, wakings: 2 }), e("energy", { energy: 6 }), e("food", { meal: "breakfast" }), e("medication", { name: "Omeprazole" })] },
  { say: "so tired today only slept 3 hours cos of the pain in my hips its about a 7", expect: [e("energy", {}), e("sleep", { hours: 3 }), e("pain", { location: ["hip-l", "hip-r"], severity: 7 })] },
  { say: "went bed at 11 got up at 6 still knackered had 2 coffees already", expect: [e("sleep", { bedtime: "23:00", waketime: "06:00", hours: 7 }), e("energy", {}), e("drink", { type: "coffee", count: 2 })] },
  { say: "Slept about 9 hours but woke up unrefreshed, brain fog is bad, about a 6, not eaten yet", expect: [e("sleep", { hours: 9, refreshed: "no" }), e("symptom", { symptoms: ["brain-fog"], severity: 6 })] },
  { say: "nightmare of a night kids up slept 2 hours maybe 3 head pounding 6 out of 10 no tablets yet", expect: [e("sleep", {}), e("headache", { severity: 6 })] },
  // ----- Gut -----
  { say: "belly is so bloated had pasta for lunch and then it blew up like a balloon also been to the loo 3 times all loose", expect: [e("symptom", { symptoms: ["bloating"] }), e("food", { meal: "lunch", contains: ["gluten"] }), e("bowel", { bristol: 6 })] },
  { say: "ibs flaring stomach cramps about a 6 had toast this morning took buscopan and it helped a bit", expect: [e("pain", { severity: 6, character: ["cramping"] }), e("food", { contains: ["gluten"] }), e("medication", { name: "Buscopan" })] },
  { say: "had a poo this morning type 6 bit urgent then felt sick after id say a 4", expect: [e("bowel", { bristol: 6, urgency: "urgent" }), e("symptom", { symptoms: ["nausea"], severity: 4 })] },
  { say: "constipated again nothing for 3 days feel really bloated and wind is terrible drinking loads of water had about 2 litres today", expect: [e("symptom", {}), e("drink", { type: "water", amount: 2000 })] },
  { say: "ate a curry last night big mistake diarrhoea all morning and my tummy hurts like a 7", expect: [e("food", { contains: ["spicy"] }), e("symptom", { symptoms: ["diarrhoea"] }), e("pain", { location: ["tummy-lower"], severity: 7 })] },
  { say: "heartburn after dinner about a 5 took gaviscon", expect: [e("symptom", { symptoms: ["reflux"], severity: 5 }), e("medication", { name: "Gaviscon" })] },
  // ----- Head -----
  { say: "migraine started about 2 hours ago left side behind my eye 8 out of 10 feel sick with it and lights are hurting took sumatriptan 50mg", expect: [e("headache", { severity: 8, location: ["eye-l"], medClass: ["triptan"] }), e("symptom", {}), e("medication", { name: "Sumatriptan", dose: "50mg" })] },
  { say: "got a headache its not too bad maybe a 3 think its cos ive only had one coffee and hardly any water", expect: [e("headache", { severity: 3 }), e("drink", { type: "coffee" })] },
  { say: "head hurts neck hurts everything hurts 6 out of 10 took ibuprofen at 9am and paracetamol at 1pm", expect: [e("headache", { severity: 6 }), e("pain", {}), e("medication", { name: "Ibuprofen" }, { at: "09:00" }), e("medication", { name: "Paracetamol" }, { at: "13:00" })] },
  // ----- Joints and pain -----
  { say: "knees are bad today both of them like a 6 or 7 hands stiff this morning cant grip anything", expect: [e("pain", { location: ["knee-l", "knee-r"] }), e("pain", { location: ["hand-l", "hand-r"], character: ["stiffness"] })] },
  { say: "right shoulder is a 5 left knee is a 7 lower back is a 4", expect: [e("pain", { location: ["shoulder-r"], severity: 5 }), e("pain", { location: ["knee-l"], severity: 7 }), e("pain", { location: ["lower-back"], severity: 4 })] },
  { say: "Fibro flare. Pain all over, 8 out of 10. Shattered. Been in bed all day. Took tramadol.", expect: [e("pain", { location: ["all-over"], severity: 8 }), e("energy", { activity: "bed" }), e("medication", { name: "Tramadol" })] },
  { say: "my feet are burning again its about a 6 and pins and needles in my hands", expect: [e("pain", { location: ["foot-l", "foot-r"], severity: 6, character: ["burning"] }), e("symptom", { symptoms: ["numbness-tingling"] })] },
  // ----- PoTS and energy -----
  { say: "nearly passed out in the shower heart racing dizzy like a 7 had to lie down for an hour", expect: [e("symptom", {})] },
  { say: "stood up too quick went dizzy maybe a 5 had some electrolytes and a big glass of water", expect: [e("symptom", { symptoms: ["dizziness"], severity: 5 }), e("drink", { type: "water" })] },
  { say: "crashed hard after going to the shops yesterday energy is like a 1 napped for 2 hours still wrecked", expect: [e("energy", { energy: 1 }), e("nap", { minutes: 120 })] },
  { say: "energy a 4 mood a 5 pain a 6 in my back slept 6 hours", expect: [e("energy", { energy: 4 }), e("mood", { mood: 5 }), e("pain", { location: ["lower-back"], severity: 6 }), e("sleep", { hours: 6 })] },
  { say: "napped at 1pm for 45 mins and then again for about 20 mins feel a bit better energy maybe 5", expect: [e("nap", { minutes: 45 }), e("nap", { minutes: 20 }), e("energy", { energy: 5 })] },
  // ----- Mood -----
  { say: "feeling really down today mood like a 3 stressed about work slept badly 5 hours", expect: [e("mood", { mood: 3 }), e("sleep", { hours: 5 })] },
  { say: "anxietys through the roof 8 out of 10 heart going mad had 3 coffees probably didnt help", expect: [e("mood", { anxiety: 8 }), e("drink", { type: "coffee", count: 3 })] },
  { say: "actually an alright day mood 7 energy 6 had a walk no pain really", expect: [e("mood", { mood: 7 }), e("energy", { energy: 6 }), e("recap", { overall: 5 })] },
  // ----- Period -----
  { say: "came on this morning really heavy cramps are an 8 took naproxen and mefenamic acid", expect: [e("period", { flow: "heavy", pain: 8 }), e("medication", { name: "Naproxen" }), e("medication", { name: "Mefenamic Acid" })] },
  { say: "day 2 of my period heavy with clots back ache about a 5 feeling low", expect: [e("period", { flow: "heavy" }), e("pain", { location: ["lower-back"], severity: 5 }), e("mood", {})] },
  { say: "spotting again and pelvic pain 6 out of 10 been to the gp today she wants a scan", expect: [e("period", { flow: "spotting" }), e("pain", { location: ["pelvis"], severity: 6 }), e("appointment", { kind: "gp" })] },
  // ----- Bladder -----
  { say: "up 4 times in the night for a wee so slept rubbish maybe 5 hours", expect: [e("bladder", { kind: "wee" }), e("sleep", { hours: 5 })] },
  { say: "leaked a bit when i laughed and then again when i sneezed had 2 teas this morning", expect: [e("bladder", { kind: "leak" }), e("drink", { type: "tea", count: 2 })] },
  // ----- Appointments -----
  { say: "saw the rheumatologist this morning he said to stay on methotrexate bloods in 3 months joints about a 5", expect: [e("appointment", { kind: "specialist" }), e("pain", { location: ["joints"], severity: 5 })] },
  { say: "had bloods done at the gp surgery feeling faint after had a biscuit and a tea", expect: [e("appointment", { kind: "test" }), e("food", { contains: ["gluten"] }), e("drink", { type: "tea" })] },
  // ----- Food and drink -----
  { say: "toast for breakfast soup for lunch and fish and chips for tea", expect: [e("food", { meal: "breakfast" }), e("food", { meal: "lunch" }), e("food", { meal: "dinner", contains: ["fatty"] })] },
  { say: "drinks today 2 coffees 3 teas a can of coke and about a litre of water", expect: [e("drink", { type: "coffee", count: 2 }), e("drink", { type: "tea", count: 3 }), e("drink", { type: "fizzy" }), e("drink", { type: "water", amount: 1000 })] },
  { say: "not eaten much just a banana and a yoghurt had a couple of pints last night", expect: [e("food", { contains: ["fruit", "dairy"] }), e("drink", { type: "alcohol" })] },
  // ----- Typos and text speak -----
  { say: "slpet 5 hrs, bad hedache abt a 6, tuk ibuprofen", expect: [e("sleep", { hours: 5 }), e("headache", { severity: 6 }), e("medication", { name: "Ibuprofen" })] },
  { say: "feel realy sick 2day n dizzy, abt 5/10. had toast 4 breakfast", expect: [e("symptom", { symptoms: ["nausea", "dizziness"], severity: 5 }), e("food", { meal: "breakfast" })] },
  { say: "knakered. engery 2. napt for 1hr", expect: [e("energy", { energy: 2 }), e("nap", { minutes: 60 })] },
  { say: "stomache pain 7/10 an diahorea, tok imodium", expect: [e("pain", { severity: 7 }), e("symptom", { symptoms: ["diarrhoea"] }), e("medication", { name: "Imodium" })] },
  { say: "me back hurts alot its a 8 i take tramadol and gabapentin this morning", expect: [e("pain", { location: ["lower-back"], severity: 8 }), e("medication", { name: "Tramadol" }), e("medication", { name: "Gabapentin" })] },
  { say: "i am sleeping only 4 hour and have big pain in the head 7 of 10", expect: [e("sleep", { hours: 4 }), e("headache", { severity: 7 })], note: "English as a second language" },
  { say: "yesterday i have eat pizza and after my stomach is pain very much 8", expect: [e("food", { contains: ["gluten"] }), e("pain", { severity: 8 })], note: "English as a second language" },
  { say: "today no good, very tired, legs is hurting 6, i drink 1 coffee", expect: [e("energy", {}), e("pain", { severity: 6 }), e("drink", { type: "coffee" })], note: "English as a second language" },
  // ----- Corrections, asides and rambling -----
  { say: "um so yeah had a headache this morning about a 5 no actually more like a 6 and i took some paracetamol", expect: [e("headache", { severity: 6 }), e("medication", { name: "Paracetamol" })] },
  { say: "slept 6 hours no wait 7 hours", expect: [e("sleep", { hours: 7 })] },
  { say: "what else oh yeah my knee the left one is about a 4 and i had a nap for half an hour", expect: [e("pain", { location: ["knee-l"], severity: 4 }), e("nap", { minutes: 30 })] },
  { say: "havent had a headache today which is good but im exhausted and my back aches about a 5", expect: [e("energy", {}), e("pain", { location: ["lower-back"], severity: 5 })] },
  { say: "no nausea today no headache just tired energy a 4", expect: [e("energy", { energy: 4 })] },
  { say: "my mum had a migraine yesterday but im ok slept 8 hours", expect: [e("sleep", { hours: 8 })] },
  { say: "forgot my tablets this morning so pain is a 7 in my hands", expect: [e("pain", { location: ["hand-l", "hand-r"], severity: 7 })] },
  { say: "walked the dog went to asda cooked tea watched telly", expect: [] },
  { say: "need to ring the gp tomorrow about my bloods and pick up my prescription", expect: [] },
  { say: "do you think coffee gives me headaches", expect: [], note: "a question" },
  // ----- Whole day -----
  { say: "ok whole day then slept 6 hours had cereal for breakfast took my levothyroxine headache came on about lunch about a 5 took ibuprofen had a sandwich for lunch napped for an hour in the afternoon feeling a bit low", expect: [e("sleep", { hours: 6 }), e("food", { meal: "breakfast" }), e("medication", { name: "Levothyroxine" }), e("headache", { severity: 5 }), e("medication", { name: "Ibuprofen" }), e("food", { meal: "lunch" }), e("nap", { minutes: 60 }), e("mood", {})] },
  { say: "todays been a 3 out of 10 to be honest pain in my neck and shoulders all day 7 no energy cried twice mood on the floor", expect: [e("recap", { overall: 3 }), e("pain", { location: ["neck", "shoulder-l", "shoulder-r"], severity: 7 }), e("energy", { energy: 1 }), e("mood", {})] },
  { say: "good day today only took one paracetamol had 6 glasses of water and slept 8 hours last night energy 7", expect: [e("recap", { overall: 7 }), e("medication", { name: "Paracetamol" }), e("drink", { type: "water", count: 6 }), e("sleep", { hours: 8 }), e("energy", { energy: 7 })] },
];
