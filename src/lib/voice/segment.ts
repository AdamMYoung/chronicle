/**
 * Finding where one thing ends and the next begins. Speech recognition gives
 * no commas ("slept 5 hours headache about a 6 took two paracetamol had a
 * coffee"), so this looks for words that start something new and puts the
 * commas in. It also drops the parts that didn't happen: "no headache",
 * "didn't nap", plans, questions, and talk about other people.
 */
import { DRINK_TYPES, DRUGS, SYMPTOM_TERMS } from "./lexicon";

/** Any body part word, for the patterns below. */
export const PART = "(?:shoulder blades?|back|neck|chest|stomach|tummy|belly|abdomen|pelvis|groin|shoulders?|arms?|biceps?|forearms?|elbows?|hands?|wrists?|fingers?|thumbs?|hips?|thighs?|quads?|hamstrings?|knees?|shins?|calf|calves|foot|feet|ankles?|toes?|heels?|buttocks?|bum|joints?|legs?|jaw)";

const plain = SYMPTOM_TERMS.flatMap((s) => [...s.say.filter((x) => /^[a-z -]+$/.test(x)), ...(s.forms ?? [])]).filter((w) => w !== "wind" && w !== "numb" || true);
const SYMPTOM = `(?:${[...plain].sort((a, b) => b.length - a.length).join("|")})`;
const DRUG = `(?:${DRUGS.map((d) => d.re).join("|")})`;
const DRINK = `(?:${DRINK_TYPES.map((d) => d.re).join("|")})`;
const TIRED = "(?:tired|exhausted|fatigued|drained|wiped out|shattered|knackered|wrecked|cream crackered|worn out|zonked)";
const HEAD = "(?:headaches?|migraines?|head (?:is |was |really |still )*(?:pounding|throbbing|hurts?|hurting|splitting|aching|banging|killing|feels))";
const RATED = "(?:energy(?: levels?)?|mood|stress(?:ed)?|anxiety|anxious|brain fog|sleep quality)";

/** Little words that belong to whatever comes after them. */
const LEAD =
  "(?:(?:i|i'm|i've|i'd|i was|i had|and|my|the|both|both my|both of my|a|an|some|another|left|right|lower|upper|bad|terrible|awful|horrible|mild|slight|dull|splitting|really|very|so|quite|pretty|proper|absolutely|totally|completely|just|only|still|also|now|bit|a bit|bit of|a bit of|been|feel|feeling|felt|am|got|have|had|having|getting|with|then|too|dead|big|constant|sharp|stabbing|shooting|burning|throbbing|aching|sore|stiff) )*";

const VERB =
  "(?:slept|napped|dozed|nodded off|snoozed|took|taken|popped(?! (?:out|off|back))|swallowed|drank|drunk|ate|eaten|snacked|grabbed|finished|saw|seen|went|woke|woken|got up|vomited|threw up|throwing up|leaked|peed|weed|managed|crashed|came on|tossed n turned|used my|injected|applied|needed (?:a|an|my|some)|needing|had|having|have had|got (?:about|around|maybe|only|roughly|\\d)|got through|been (?:to|for|on the)|overdid|lay|laid|lying|walked|went back|sleep was|quite|bed at|up at)";

const STATE = "(?:is|are|was|were|feels?|felt|hurts?|hurting|hurt|aches?|ached|aching|sore|pains?|painful|stiff|swollen|cramps?|cramping|burning|throbbing|tingling|numb|killing|in bits|playing up|been|really|still)";

const STARTS = [
  `${LEAD}${VERB}\\b`,
  `${LEAD}${HEAD}\\b`,
  `${LEAD}${RATED}\\b`,
  `${LEAD}(?:pain|pains|cramps?|cramping|period|bleeding|spotting|(?:light|medium|heavy|normal) (?:flow|bleeding|period)|stressed|joint pain|stools?|poo|runny poo|loose poo|wee|leak|nap|naps)\\b`,
  `${LEAD}${PART} (?:the (?:left|right) one |and )?(?:(?:a bit|really|very|so|quite|still|all) )?${STATE}\\b`,
  `${LEAD}${TIRED}\\b`,
  `${LEAD}(?:feel|feeling|felt|been) (?:sick|low|down|sad|happy|good|great|calm|anxious|stressed|nauseous|dizzy|rough|teary|tearful|okay|ok|a bit|really|very|so|quite|refreshed)\\b`,
  `${LEAD}${SYMPTOM}\\b`,
  `(?:my |some |\\d+ |another )*${DRUG}(?= (?:at |about |\\d|this|last))`,
  `(?:\\d+|a|an|another|one) (?:(?:big|small|large|cups?|mugs?|glass|glasses|pints?|cans?|bottles?|litres?|ml|of) )*${DRINK}\\b`,
  "another at \\d",
  "(?:for )?(?:breakfast|lunch|dinner) (?:was|toast|cereal|porridge|soup)\\b",
  "type [1-7]\\b",
  `no (?:real |more |sign of )?(?:${HEAD}|pains?|naps?|coffee|tea|alcohol|tablets|painkillers|meds|periods?|bleeding|blood|appetite|nausea|${SYMPTOM})\\b`,
  `not (?:really |very |too )?(?:${SYMPTOM})\\b`,
  "(?:i )?(?:didn't|haven't|hadn't|wasn't|never|don't|can't|couldn't)\\b",
  "(?:today|the day|my day) (?:was|has been|is)\\b",
  "(?:i've |i |had |actually |had a |a |pretty |really |not a |not the |today )*(?:great|good|bad|rough|rubbish|awful|terrible|alright|ok|okay|decent|brilliant|worst) day\\b",
  "(?:my (?:mum|dad|sister|brother|husband|wife|partner|friend|son|daughter|nan)|the kids|the dog|the cat) (?:had|has|was|is|made|took|got)\\b",
  "(?:need to|remind me|going to have|i should|i usually|i normally)\\b",
];
/** Right after a number a bare body part is a new sore place: "hands 6 knees 7". */
const AFTER_NUMBER = new RegExp(`^(?:(?:my|the|both|left|right|lower|upper|both my) )*${PART}\\b`);
/** "...last night | this morning feel sick": a second time of day opens a new part. */
const DAYPART = "(?:this morning|this afternoon|this evening|last night|yesterday|tonight)";
const NEXT_DAYPART = new RegExp(`^${DAYPART} (?:${STARTS.join("|")})`);
/** Someone who starts with the time of day tends to keep doing it. */
const LEADS_WITH_DAYPART = new RegExp(`^(?:\\w+ )?${DAYPART}\\b`);

/** Once a time has been said, the next "something at 11am" is a new thing: "porridge at 8am a banana at 11am". */
const TIMED = /^(?:a |an |some |\d+ )?[a-z]+ at \d{1,2}(?::\d\d)? ?(?:am|pm)\b/;
const START = new RegExp(`^(?:${STARTS.join("|")})`);

/** If one of these is just before, what follows still belongs to it: "for a headache", "when I got up", "my left knee". */
const GLUE = new Set(
  "my the a an and with for in on of to from by because when after before if as than i i'm i've i'd was is are were be been feel feeling felt got had have having like about both no not very really so quite left right lower upper bad terrible awful mild slight only just maybe since while during between its it's or either their his her your our some more until till that which where who she he they we you two three less bit pretty proper absolutely morning's don't didn't can't couldn't haven't hadn't wasn't never too dead big at sharp dull constant totally completely say me also still then now medicine tablet tablets painkiller called get gets gives started starts".split(" "),
);
const NEGATIVE = /^(?:(?:i|i've|i'm|there's|and|but|really|today|just|still|well|got|had|have|also|so|luckily|thankfully|honestly) )*(?:no|not|never|didn't|don't|haven't|hadn't|hasn't|wasn't|isn't|aren't|weren't|couldn't|can't|without|zero)\b/;

/** Put a comma before each word that starts something new. */
export function cut(text: string): string {
  const words = text.split(" ");
  const out: string[] = [];
  let from = 0;
  /** Words already read as the start of the current part ("light bleeding" is one start, not two). */
  let taken = 0;
  for (let i = 0; i < words.length; i++) {
    if (i === from) taken = i + startLength(words.slice(i).join(" "));
    const prev = words[i - 1] ?? "";
    if (i > from && i >= taken && !/[,.;!?]$/.test(prev)) {
      const rest = words.slice(i).join(" ");
      const glued = GLUE.has(prev.replace(/[^a-z']/g, ""));
      const number = /^\d+(?:\.\d+)?$/.test(prev) && !/^type$/.test(words[i - 2] ?? "");
      const soFar = words.slice(from, i).join(" ");
      const fresh = (!glued && START.test(rest) && !carriesOn(soFar, rest)) || (number && AFTER_NUMBER.test(rest)) || (LEADS_WITH_DAYPART.test(text) && NEXT_DAYPART.test(rest)) || (!glued && TIMED.test(rest) && /\bat \d|\d ?(?:am|pm)\b/.test(soFar)) || (NEGATIVE.test(soFar) && /^(?:just|only|but)\b/.test(rest));
      // "woke up with a headache": the headache is its own entry.
      const withHead = prev !== "and" && new RegExp(`^with (?:a |an |my )?(?:\\w+ )?${HEAD}\\b`).test(rest) && !glued;
      if (fresh || withHead) {
        out.push(",");
        from = i;
        taken = i + startLength(rest);
      } else if (glued) {
        // "and mefenamic acid at 1pm": still one start, though the "and" kept it joined on.
        taken = i + (START.exec(rest)?.[0].trim().split(" ").length ?? 0);
      }
    }
    out.push(words[i]);
    if (/[,.;!?]$/.test(words[i])) from = i + 1;
  }
  return out.join(" ").replace(/ ,/g, ",");
}

const startLength = (rest: string) => (START.exec(rest) ?? NEXT_DAYPART.exec(rest))?.[0].trim().split(" ").length ?? 0;

/** Places a start word is really part of the same thing. */
function carriesOn(before: string, rest: string): boolean {
  // "a 30 minute nap", "2 hours nap", "7 hours sleep".
  if (/\b(?:hours?|minutes?|mins?|hrs?|\d)$/.test(before) && /^(?:nap|naps|sleep|wee|poo|coffees?|teas?)\b/.test(rest)) return true;
  // "6 pain", "a really bad period", "type 6 poo".
  if (/\b(?:type|type \d|loose|runny|hard|watery|normal|soft|half|a \d+)$/.test(before) && /^(?:poo|stools?|cramps?|\d)/.test(rest)) return true;
  if (/^period\b/.test(rest) && /\b(?:light|heavy|medium|painful|day \d of)$/.test(before)) return true;
  if (/^type [1-7]\b/.test(rest) && /\b(?:poo|stool|stools|loo|toilet|bowels?|went|times|all)\b/.test(before)) return true;
  if (/^(?:cramps?|cramping|pains?)\b/.test(rest) && new RegExp(`(?:${PART}|period|joint|muscle|stabbing)$`).test(before)) return true;
  if (/^(?:hurts?|aches?|aching)\b/.test(rest)) return true;
  return false;
}

/* ---------- What to leave out ---------- */

const NOT_A_DENIAL =
  /\b(?:energy|sleep|slept|wink|refreshed|rested|finish(?:ed)?|empty|make it|like (?:it|this|that)|sure|day|much|very|too|great|good|well|stop|shift|get rid|shake|think|straight|bad|nothing left)\b/;
const PLAN =
  /\b(?:need to|remind me|remember to|remembered to|going to (?:have|take|try|book|go|make|get|see|cut)|i'll|will|want to|i'd like to|should|might|thinking of|planning|usually|normally|ran out of|run out of|stopped taking|come off|came off|forgot|forgotten|missed|skipped|used to|if i|whenever i|every time i|(?:read|heard|saw) (?:an|about|that)|article|wish|picking up|waiting (?:on|for)|(?:i|we) hope|hoping|thinking (?:about|of)|in a (?:bit|minute|while|sec)|going to bed|off to bed|what time|giving up|try cutting|supposed to|allowed)\b/;
const QUESTION = /^(?:(?:so|um|ok|and|hey) )*(?:should|shall|can|could|do|does|is|are|how|why|when|will|would|what)(?: do| does| is| are)? (?:i|you|it|this|that|coffee|tea|the|there)\b/;
const OTHERS = "sister|brother|mum|mom|dad|mother|father|wife|husband|partner|friend|son|daughter|colleague|boss|dog|cat|nan|nana|gran|grandad|auntie|aunt|uncle|cousin|neighbour|boyfriend|girlfriend|baby|kids?|children|mate|housemate";
const SOMEONE_ELSE = new RegExp(`\\b(?:my (?:${OTHERS})|the (?:dog|cat|kids|baby|children)|he|she|they|his|her|their)\\b`);
const SPEAKER = /\b(?:i|i'm|i've|i'd|me|myself)\b|\bmy (?!(?:sister|brother|mum|mom|dad|mother|father|wife|husband|partner|friend|son|daughter|colleague|boss|dog|cat|nan|gran|baby|kids?|children|mate)\b)/;

/** Something that did not happen to the person speaking, so nothing in it is logged. */
export function leaveOut(clause: string, before?: { someoneElse: boolean }): "not" | "else" | null {
  // "with the kids", "for my husband": they are there, but it isn't about them.
  const about = clause.replace(new RegExp(`\\b(?:with|to|from|at|by|after|before|near|like) (?:my|the|a) (?:${OTHERS})\\b`, "g"), "");
  if (/^(?:made|gave|got|bought|cooked)\b.*\b(?:for|the|my) /.test(clause) && SOMEONE_ELSE.test(clause)) return "else";
  // "I get a headache": a habit, not something that just happened.
  if (/^i (?:always |often |sometimes |usually )?get\b/.test(clause) && !/\d|\b(?:today|now|this)\b/.test(clause)) return "not";
  if (SOMEONE_ELSE.test(about) && !SPEAKER.test(clause)) return "else";
  if (before?.someoneElse && !SPEAKER.test(clause)) return "else";
  // A visit in the future is for the appointment rule to weigh up; anything else planned did not happen.
  if (QUESTION.test(clause)) return "not";
  if (PLAN.test(clause) && !/\bforgot (?:to say|to mention)\b/.test(clause)) return "not";
  if (/\btomorrow\b/.test(clause) && !/\b(?:today|now|took|had)\b/.test(clause)) return "not";
  if (NEGATIVE.test(clause) && !NOT_A_DENIAL.test(clause)) return "not";
  return null;
}

const JOINED = new RegExp(`\\b(${PART}) and ((?:my |the |left |right |lower |upper |both )*${PART})\\b`, "g");

/** The separate things said, in order, with the ones that did not happen taken out. */
export function clauses(text: string): string[] {
  // "neck and shoulders" is one complaint, so that "and" is not a break.
  let s = text;
  // "Nurofen plus a coffee" is two things. "Nurofen plus" is the one with codeine.
  s = s.replace(/\bnurofen plus (?=(?:an?|some|my|the|\d+)\b)/g, "nurofen, ");
  for (let i = 0; i < 2; i++) s = s.replace(JOINED, "$1 plus-part $2");
  const parts = cut(s)
    .split(/\s*(?:[;!?,]|\.(?=\s|$)|\bbut\b|\bthen\b|\balso\b|(?<!\bnurofen )\bplus\b(?!-)|\band\b|\bwhile\b|\bso\b(?! (?:tired|bad|sore|stiff|sick|low|bloated|dizzy|exhausted|anxious|stressed|painful|knackered|much|foggy|down|drained|itchy))|\bbecause\b)\s*/)
    .map((c) => c.replace(/plus-part/g, "and").replace(/^(?:um|er|erm|uh|oh|yeah|ok|okay|right|well|basically|anyway|honestly|actually|like|yes|now)\b(?! (?:hip|knee|shoulder|hand|foot|arm|leg|side|eye|ankle|wrist|elbow|calf|thigh|temple|day|one))\s*/, "").trim())
    .filter(Boolean);
  const out: string[] = [];
  let someoneElse = false;
  for (const c of parts) {
    const why = leaveOut(c, { someoneElse });
    // "my sister has | terrible migraines": the rest of the sentence is hers too. "she wants a scan | headache 5" is not.
    someoneElse = why === "else" && (/\b(?:has|had|got|gets|is|was|with|having)$/.test(c) || (/^(?:my|the|she|he) /.test(c) && /^(?:has|takes|gets|had|was|is|took|she|he)\b/.test(parts[parts.indexOf(c) + 1] ?? "")));
    if (!why) out.push(c);
  }
  return out;
}
