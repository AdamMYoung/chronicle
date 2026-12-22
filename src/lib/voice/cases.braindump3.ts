/**
 * A third round of brain dumps: longer stories, other voices, and a lot of
 * ordinary talk that must log nothing. Same rules as cases.braindump.ts.
 */
import type { Case } from "./cases";
import { e } from "./cases";

/** Paragraph-long, the way someone fills in the whole week's gap in one go. */
const LONG: Case[] = [
  { say: "okay so i woke up about 6 with a banging headache probably an 8 so i took two paracetamol and went back to bed slept another two hours then it was down to about a 4 had some toast and a cup of tea and just felt really drained all day energy was like a 2 and my neck was stiff as well", expect: [e("sleep", {}), e("headache", { severity: 8 }), e("medication", { name: "Paracetamol" }), e("food", { contains: ["gluten"] }), e("drink", { type: "tea" }), e("energy", { energy: 2 }), e("pain", { location: ["neck"], character: ["stiffness"] })] },
  { say: "this morning i had scrambled eggs and a coffee then about an hour later my stomach started cramping maybe a 6 and i had to rush to the toilet it was type 7 no blood then i was ok until dinner had some plain pasta and it was fine", expect: [e("food", { contains: ["eggs"] }), e("drink", { type: "coffee" }), e("pain", { location: ["tummy-upper"], severity: 6, character: ["cramping"] }), e("bowel", { bristol: 7, urgency: "urgent" }), e("food", { contains: ["gluten"] })] },
  { say: "slept about 5 hours woke up 4 times because my hips hurt theyre about a 6 took my duloxetine and some ibuprofen this morning energy about a 4 mood not great maybe a 4 had cereal for breakfast and two coffees and i need to ring the surgery later", expect: [e("sleep", { hours: 5, wakings: 4 }), e("pain", { location: ["hip-l", "hip-r"], severity: 6 }), e("medication", { name: "Duloxetine" }), e("medication", { name: "Ibuprofen" }), e("energy", { energy: 4 }), e("mood", { mood: 4 }), e("food", { meal: "breakfast" }), e("drink", { type: "coffee", count: 2 })] },
  { say: "had my appointment with the neurologist today he upped my topiramate feeling a bit anxious about it like a 5 headache was a 3 this afternoon and i slept fine last night about 7 hours", expect: [e("appointment", { kind: "specialist" }), e("mood", { anxiety: 5 }), e("headache", { severity: 3 }), e("sleep", { hours: 7 })] },
  { say: "my period came on last night and its really heavy ive changed my pad 6 times cramps are about an 8 took naproxen at 9am and mefenamic acid at 1pm been curled up with a hot water bottle all day havent eaten anything", expect: [e("period", { flow: "heavy", pain: 8 }), e("medication", { name: "Naproxen" }, { at: "09:00" }), e("medication", { name: "Mefenamic Acid" }, { at: "13:00" })] },
  { say: "so yesterday was a good day i did the garden and went for a walk and now today im paying for it everything hurts 7 out of 10 cant get off the sofa energy 1 napped twice for about an hour", expect: [e("recap", {}), e("pain", { severity: 7 }), e("energy", { energy: 1 }), e("nap", { minutes: 60 }), e("nap", { minutes: 60 })] },
];

/** Same facts, ten ways of saying them. */
const SAME_THING: Case[] = [
  ...["headache 6", "headache's a 6", "got a headache its a 6", "my head is a 6", "my heads about a 6 today", "headache six out of ten", "headache 6/10", "head hurting 6", "ive a 6 out of 10 headache", "headache - 6"].map((say) => ({ say, expect: [e("headache", { severity: 6 })] })),
  ...["slept 6 hours", "6 hours sleep", "got 6 hours", "sleep 6hrs", "i slept for six hours last night", "had about 6 hours of sleep", "slept 6h", "only 6 hours sleep last night", "managed 6 hours last night", "six hours kip"].map((say) => ({ say, expect: [e("sleep", { hours: 6 })] })),
  ...["energy 3", "energy's a 3", "energy level 3", "energy 3/10", "my energy is about 3", "energy levels at a 3", "3 out of 10 for energy", "id rate my energy a 3", "energy: 3"].map((say) => ({ say, expect: [e("energy", { energy: 3 })] })),
  ...["left knee pain 5", "pain in my left knee 5", "my left knee is a 5", "left knee's hurting about a 5", "knee pain on the left 5", "my knee hurts the left one its a 5", "sore left knee 5/10", "5 out of 10 pain in left knee"].map((say) => ({ say, expect: [e("pain", { location: ["knee-l"], severity: 5 })] })),
  ...["took paracetamol", "had paracetamol", "ive had some paracetamol", "just taken a paracetamol", "2 paracetamol", "took a couple of paracetamol", "popped some paracetamol", "ive taken my paracetamol", "taking paracetamol now", "had to take paracetamol"].map((say) => ({ say, expect: [e("medication", { name: "Paracetamol" })] })),
  ...["two coffees", "had 2 coffees", "2 cups of coffee", "coffee x2", "coffee x 2", "ive had a couple of coffees", "drank two coffees", "two mugs of coffee", "2x coffee"].map((say) => ({ say, expect: [e("drink", { type: "coffee", count: 2 })] })),
  ...["napped for 30 minutes", "30 min nap", "half hour nap", "had a 30 minute nap", "nap 30 mins", "nap: 30 minutes", "slept for half an hour this afternoon", "dozed for half an hour"].map((say) => ({ say, expect: [e("nap", { minutes: 30 })] })),
  ...["mood 4", "mood's a 4", "my mood is about a 4", "mood is 4/10", "id say my mood is a 4", "mood four"].map((say) => ({ say, expect: [e("mood", { mood: 4 })] })),
  ...["feel sick 5", "feeling sick about a 5", "nausea 5", "nauseous 5/10", "i feel really sick like a 5", "felt sick its a 5"].map((say) => ({ say, expect: [e("symptom", { symptoms: ["nausea"], severity: 5 })] })),
];

/** Ordinary talk. Logging any of this would be a mistake in somebody's medical diary. */
const ORDINARY: Case[] = [
  "the weather has been awful all week",
  "i was talking to my neighbour about her knee operation",
  "we had the family round on saturday it was lovely",
  "i left my tablets at my sisters house",
  "the number 6 bus was late again",
  "ive got to be up at 6 tomorrow",
  "my phone battery is at 5 percent",
  "watching a film with the kids tonight",
  "the doctors surgery is shut on bank holidays",
  "i start my new job in 3 weeks",
  "turn left then right at the lights",
  "she said her migraine lasted 3 days",
  "he had a coffee and i waited in the car",
  "how much water should i drink",
  "is it ok to take ibuprofen with food",
  "what time did i take my tablets",
  "delete that",
  "stop",
  "yes",
  "no thats wrong",
  "it costs 7 pounds a month",
  "the match finished 3 2",
  "i walked 5 miles",
  "my son is 7 and my daughter is 4",
  "weve run out of tea bags",
  "the heating is broken",
  "i dont drink coffee",
  "i cant take ibuprofen",
  "booked in for a scan next month",
  "waiting on a referral to the pain clinic",
  "got a letter from the hospital",
  "the pharmacist was really helpful last time",
  "my mum used to get terrible headaches",
  "i might have a nap in a bit",
  "going to bed now",
  "i hope i sleep tonight",
  "no more coffee for me",
  "thinking about giving up wine",
  "my back garden needs doing",
  "ive got a hand delivered letter",
].map((say) => ({ say, expect: [] }));

export const BRAINDUMP_3: Case[] = [...LONG, ...SAME_THING, ...ORDINARY];
