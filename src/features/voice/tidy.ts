/**
 * Cleaning up what was said or typed before anything reads it: text speak
 * ("2day", "abt", "x2"), missing apostrophes, note form (bullets, colons),
 * misspelt everyday words and changes of mind ("a 4, no sorry, a 6").
 *
 * Everyday words are put right quietly. Medicines, symptoms and headaches are
 * not: fuzzy.ts guesses those and the person is asked first.
 */
import { nlp } from "./nlp";
import { DRINK_TYPES, DRUGS, FOOD_WORDS, plural } from "./lexicon";

/* ---------- Text speak, contractions and note form ---------- */

const NOUN_IS = "back|head|neck|knee|hip|shoulder|stomach|tummy|belly|chest|throat|foot|hand|wrist|ankle|elbow|leg|arm|energy|mood|anxiety|stress|sleep|pain|today|migraine|headache|it|that|there|what|heart|period";

const REPLACE: [RegExp, string][] = [
  // Note form: bullets, new lines, "energy: 4", "breakfast - toast", "nap / energy 4".
  [/(?:^|\n)\s*[-*•]\s+/g, ", "],
  [/\n+/g, ", "],
  [/\s[/|]\s/g, ", "],
  [/\s\+\s/g, " and "],
  [/\s&\s/g, " and "],
  [/[()[\]"“”]/g, " "],
  [/\s[-–—]+\s/g, " "],
  [/([a-z]):\s*/g, "$1 "],
  [/…|\.{2,}/g, ", "],
  // Asking it to log something is the same as saying it.
  [/^\s*(?:(?:hi|hiya|hello|hey|please|ok|so|um|right)[ ,]+)*(?:(?:can|could|would) you (?:please )?|i(?:'d| would)? (?:want|need|like) to )?(?:please )?(?:log|add|record|put down|put|note down|note)(?: that| in| down)? (?=\S)/, ""],
  // Fillers.
  [/(?<!do )\byou know(?: what)?\b(?: like)?/g, " "], [/\b(?:to be honest|or something|i guess|if that makes sense|like i said|i suppose|or whatever|and stuff|tbh|lol|haha)\b/g, " "], [/\b(?:um+|er+m?|uh+|hmm+)\b/g, " "], [/\bi think(?= *(?:$|[,.;]|and\b|then\b|also\b|plus\b|but\b|oh\b|\w+ed\b|had\b|took\b|slept\b))/g, " "],
  // Text speak.
  [/\babt\b/g, "about"], [/\bb4\b/g, "before"], [/\b2day\b/g, "today"], [/\b2nite\b|\btonite\b/g, "tonight"], [/\blast nite\b/g, "last night"], [/\b2moro\b|\btmrw\b|\btomoz\b/g, "tomorrow"],
  [/\brly\b|\breally really\b/g, "really"], [/\bw\/\s?/g, "with "], [/\bn\b/g, "and"], [/\b(?:cuz|coz|cos|bc)\b/g, "because"], [/\bu\b/g, "you"], [/\bthx\b/g, "thanks"], [/\bsum\b/g, "some"],
  [/\b4 (?=breakfast|lunch|dinner|tea\b|supper|(?:about|an?|half|\d+)\s)/g, "for "], [/\bgp's\b/g, "gp"], [/\bdoc\b|\bdocs\b/g, "doctor"], [/\bdr's\b/g, "doctor"],
  [/\balot\b/g, "a lot"], [/\babit\b/g, "a bit"], [/\ban (?=[bcdfgjklmnpqrstvwyz]|h(?!our|onest))(?!mri\b|nhs\b|nsaid|ssri|ct\b)/g, "and "], [/\baswell\b/g, "as well"], [/\bkinda\b/g, "kind of"], [/\bgonna\b/g, "going to"], [/\bgotta\b/g, "got to"], [/\bwanna\b/g, "want to"],
  [/\bme (?=back|head|neck|knees?|hips?|legs?|feet|stomach|tummy|hands?|shoulders?)/g, "my "],
  // "7 from 10", "7 of 10", "7/10" all mean the same.
  [/\b(\d{1,2})\s*(?:\/|of|from|outta|outa)\s*(?:10|ten)\b/g, "$1 out of 10"],
  [/\b(?!out\b)(\w+) (?:of|from) ten\b/g, "$1 out of ten"],
  [/(\d)\s*l\b(?!')/g, "$1 litres"], [/(\d) ?(?:litters?|liters?|ltrs?)\b/g, "$1 litres"], [/(\d)(hours?|hrs?|mins?|minutes?|ml)\b/g, "$1 $2"], [/\b(?!omega)([a-z]{4,})(\d{1,2})\b/g, "$1 $2"], [/,(?=[a-z])/g, ", "],
  [/\b(woke|woken|wake|got|awake) (up )?(?:about|around|by) (?=\w+\b(?! times| hours| out))/g, "$1 $2at "],
  // Missing apostrophes.
  [/\bi ?m\b/g, "i'm"], [/\bive\b/g, "i've"], [/\bid (?=say|give|rate|put|like|had|call)/g, "i'd "], [/\bill (?=have|take|be|go|try|need)/g, "i'll "],
  [/\b(did|do|does|have|has|had|was|were|is|are|could|would|should)nt\b/g, "$1n't"], [/\bcant\b/g, "can't"], [/\bwont\b/g, "won't"], [/\baint\b/g, "isn't"],
  [/\b(did|do|does|have|has|had|was|were|is|are|could|would|should|can) ?not\b/g, "$1n't"], [/\bcann't\b/g, "can't"],
];

/** "my backs killing me", "energy's a 4", "todays been rough": the noun, then "is". */
const NOUN_S = new RegExp(`\\b(${NOUN_IS})(?:'s|s) (?=(?:a|an|about|around|like|been|killing|banging|pounding|throbbing|splitting|hurting|aching|gone|going|in|on|really|so|very|quite|still|not|just|only|all|playing|bad|sore|stiff|rubbish|awful|terrible|low|good|great|okay|ok|fine|high|through|heavy|light|come|started|racing|screaming|\\d)\\b)`, "g");

/** "hands 6" is both hands; only "hand's" with its apostrophe is "hand is". */
const PAIRED = /^(?:knee|hip|shoulder|hand|wrist|ankle|elbow|leg|arm|foot)$/;

/** The words that mean "I've changed my mind" between one number and the next. */
const CHANGED = "(?:(?:,|\\.)? ?\\b(?:no|nope|sorry|actually|wait|i mean|i meant|make that|make it|scratch that|hang on|hold on|or rather|well|more like|probably more like|it was more like|it's more like|is more like|it was|it's|its)\\b,?)+";
const STRONG = /\b(?:no|sorry|wait|i mean|i meant|make that|make it|scratch that|rather|more like|actually)\b/;
const UNIT = "(?: out of 10| hours?| hrs?| minutes?| mins?| times?| [a-z]+)?";
const CORRECT_NUMBER = new RegExp(`(\\d+(?:\\.\\d+)?)(${UNIT})(${CHANGED})((?: (?:a|an|about|around|like|maybe|probably))*) (\\d+(?:\\.\\d+)?)\\b(${UNIT})`, "g");

const drugWords = new Set(DRUGS.flatMap((d) => d.words));

const drinkThenMl = new RegExp(`\\b(${DRINK_TYPES.map((d) => d.re).join("|")}) (?:about )?(\\d+(?:\\.\\d+)?) ?(ml|litres?|cups?|glass(?:es)?|mugs?|pints?)\\b(?! of)`, "g");
const litresThenDrink = new RegExp(`\\b(ml|litres?|pints?|glass(?:es)?|cups?|mugs?) (${DRINK_TYPES.map((d) => d.re).join("|")})\\b`, "g");
const timesDrink = new RegExp(`\\b(\\d{1,2}) ?x (${[...DRINK_TYPES.map((d) => d.re), ...DRUGS.map((d) => d.re)].join("|")})\\b`, "g");

/** A second go at the same thing replaces the first. Runs once the numbers are digits. */
export function settle(text: string): string {
  // "coffee 2 cups", "water 500 ml", "2 litres water".
  let s = text.replace(drinkThenMl, "$2 $3 of $1").replace(litresThenDrink, "$1 of $2");
  s = s.replace(CORRECT_NUMBER, (all, _n, unit: string, how: string, _lead, second: string, unit2: string) => {
    if (!STRONG.test(how)) return all;
    // "2 coffees no 3 teas" is a list, not a correction: the second thing must be the same thing, or a bare number.
    const a = unit.trim().replace(/s$/, "");
    const b = unit2.trim().replace(/s$/, "");
    const isUnit = (u: string) => /^(?:out of 10|hour|hr|minute|min|time)$/.test(u);
    if (isUnit(b) && a !== b && isUnit(a)) return all;
    if (a && b === a) return `${second}${unit2}`;
    return `${second}${isUnit(a) || (a && !isUnit(b)) ? unit : ""}${b ? unit2 : ""}`;
  });
  s = s.replace(new RegExp(`\\b(left|right) (\\w+)(?:,? (?:no|sorry|i mean|wait|actually))+,? (?:my |the )?(left|right)(?: \\2)?\\b`, "g"), "$3 $2");
  s = s.replace(/\b([a-z][a-z-]+)(?:,? (?:no|sorry|i mean|i meant|wait|actually))+,? ([a-z][a-z-]+)\b/g, (all, a: string, b: string) => (drugWords.has(a) && drugWords.has(b) ? b : all));
  return s;
}

/* ---------- Misspelt everyday words ---------- */

/** Spellings too far out for the one-slip check below, or that are real words used by mistake. */
const MISSPELT: Record<string, string> = {
  slep: "slept", punding: "pounding", bak: "back", nek: "neck", mod: "mood", sik: "sick", lites: "lights", loos: "loose", crampz: "cramps", cramsp: "cramps", painz: "pains", watter: "water", glas: "glass", hadd: "had", afta: "after", stomch: "stomach", nockered: "knackered", knockered: "knackered", hed: "head", legz: "legs", paining: "hurting", breth: "breath", tabs: "tablets", kneees: "knees",
  slpt: "slept", slpet: "slept", sleept: "slept", sleeped: "slept", napt: "napped", naped: "napped", woek: "woke", wok: "woke", tok: "took", tuk: "took", taked: "took", drinked: "drank", eated: "ate", eatting: "eating", etting: "eating",
  tierd: "tired", tyred: "tired", exausted: "exhausted", exhuasted: "exhausted", exsausted: "exhausted", knakered: "knackered", nackered: "knackered", engery: "energy", enegry: "energy", enery: "energy", energie: "energy",
  anxeity: "anxiety", anxity: "anxiety", anxius: "anxious", stomache: "stomach", stomack: "stomach", tummie: "tummy", bakc: "back", sholder: "shoulder", shoulda: "shoulder", nee: "knee", kneee: "knee",
  ake: "ache", akes: "aches", aking: "aching", hurst: "hurts", hurtz: "hurts", hurst_: "hurts", paine: "pain", panful: "painful",
  toliet: "toilet", tiolet: "toilet", toilit: "toilet", bowls: "bowels", perod: "period", peroid: "period", heavey: "heavy", hevy: "heavy", blod: "blood",
  coffe: "coffee", cofee: "coffee", cupa: "cuppa", brekfast: "breakfast", breakfst: "breakfast", brekkie: "breakfast", brekky: "breakfast", sandwhich: "sandwich", sarnie: "sandwich",
  realy: "really", rely: "really", abot: "about", abuot: "about", agian: "again", agen: "again", mornin: "morning", yesturday: "yesterday", yesterdy: "yesterday", felling: "feeling", feelin: "feeling", feel_: "feel",
  diahorrea: "diarrhoea", diahorea: "diarrhoea", diahrea: "diarrhoea", diarhea: "diarrhoea", diarhoea: "diarrhoea", diorrhea: "diarrhoea", diareah: "diarrhoea", diarrea: "diarrhoea",
  dizy: "dizzy", dissy: "dizzy", stressd: "stressed", tabelts: "tablets", tablits: "tablets", doctar: "doctor", nausious: "nauseous", naseous: "nauseous", nausous: "nauseous",
};

const PHRASES: [RegExp, string][] = [[/\btoss(?:ed|ing) and turn(?:ed|ing)\b/g, "tossed n turned"], [/\bup and down\b/g, "up n down"], [/\bback and forth\b/g, "to n fro"], [/\bin and out\b/g, "in n out"], [/\bon and off\b/g, "on n off"], [/\bhead ache(s?)\b/g, "headache$1"], [/\btooth ache\b/g, "toothache"], [/\bback ache\b/g, "backache"], [/\bbackache\b/g, "back ache"], [/\bstomach ?ache\b/g, "stomach ache"], [/\btummy ?ache\b/g, "tummy ache"], [/\bfell asleep\b/g, "dozed off"], [/\bbrian fog\b/g, "brain fog"], [/\bbrain frog\b/g, "brain fog"], [/\bbin sick\b/g, "been sick"], [/\blite headed\b/g, "light headed"], [/\bhart (?=racing|pounding|is)/g, "heart "], [/\bloo's\b/g, "loo"]];

/** Words the diaries (and segment.ts) turn on. A word one slip away from one of these, and not a word itself, is read as it. */
const EVERYDAY = [
  "energys", "managed", "grabbed", "finished", "needed", "popped", "swallowed", "leaked", "crashed", "vomited", "stiff", "stiffness", "tingling", "cramps", "cramping", "stabbing", "shooting", "accident", "urgent", "rushed", "restless", "refreshed",
  "energy", "shattered", "exhausted", "tired", "knackered", "absolutely", "feeling", "really", "anxiety", "anxious", "stressed", "stress", "shoulder", "shoulders", "stomach", "tummy", "aching", "hurts", "hurting", "killing", "painful",
  "pounding", "throbbing", "burning", "swollen", "period", "bleeding", "spotting", "started", "heavy", "light", "breakfast", "lunch", "dinner", "slept", "sleep", "napped", "dozed", "snoozed", "hours", "minutes", "drank", "glass", "bottle",
  "toilet", "bowels", "runny", "watery", "doctor", "appointment", "hospital", "blood", "morning", "afternoon", "evening", "yesterday", "racing", "heart", "badly", "tablets", "about", "right", "knees", "hands", "wrists", "ankles", "ankle",
  ...DRINK_TYPES.flatMap((d) => d.words).flatMap((w) => [w, plural(w)]).filter((w) => /^[a-z]{5,}$/.test(w)),
  ...FOOD_WORDS.flatMap((w) => [w, plural(w)]).filter((w) => /^[a-z]{5,}$/.test(w)),
];
const EVERYDAY_SET = new Set(EVERYDAY);

/** Real words that sit one slip from an everyday one, which the tagger's own word list doesn't hold. */
const REAL = new Set(["tried", "later", "waster", "wafer", "sweat", "sweats", "sweater", "stores", "stoned", "glasses", "grass", "bother", "bottom", "mourning", "warning", "heating", "bleeping", "reeling", "healing", "peeling", "dealing", "falling", "filling", "failing", "floods", "bloods", "breads", "breast", "breath", "beard", "reading", "feeding", "needing", "heading", "handy", "fight", "night", "might", "sight", "tight", "eight", "weight", "bright", "fright", "lights", "rights", "wheat", "cheap", "chips", "ships", "shops", "chops", "choice", "juicy", "ranking", "tracing", "pacing", "facing", "matching", "arching", "itching", "aching", "aches", "ached", "acting", "stared", "staring", "starter", "starts", "start", "restarted", "sleepy", "sleeps", "steep", "sheep", "asleep", "swept", "crept", "honey", "money", "funny", "sunny", "bunny", "launch", "bunch", "punch", "hunch", "lunchtime", "winner", "thinner", "dinners", "hearty", "hears", "beans", "bean", "means", "leans", "watering", "waters", "beery", "berry", "cereals", "sweet", "sweets", "toasted", "toaster", "coast", "boast", "roast", "roasts", "slice", "spice", "price", "price", "trice", "twice", "stake", "steaks", "stressful", "stresses", "stretch", "boiled", "bowed", "badge", "tummies", "horrible", "hourly", "ours", "yours", "route", "sauce", "wrist", "waist", "ankles", "uncle", "uncles", "drink", "drunk", "drain", "prank", "plank", "blank", "burnt", "turning", "learning", "running", "sunning", "boredom"]);

let dictionary: Record<string, unknown> | undefined;
/** Is this a word the tagger already knows? Then it is not a slip. */
function isWord(w: string) {
  dictionary ??= (nlp as unknown as { model(): { one: { lexicon: Record<string, unknown> } } }).model().one.lexicon;
  return REAL.has(w) || Object.hasOwn(dictionary, w);
}

/** One slip: a letter missed, added, wrong, or two swapped. */
export function oneSlip(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

const spelt = new Map<string, string>();
function spell(word: string): string {
  if (Object.hasOwn(MISSPELT, word)) return MISSPELT[word];
  if (word.length < 5 || EVERYDAY_SET.has(word)) return word;
  const seen = spelt.get(word);
  if (seen) return seen;
  let out = word;
  if (!isWord(word)) {
    const near = EVERYDAY.filter((w) => w[0] === word[0] && oneSlip(word, w));
    // Same letters in a different order is the likeliest slip; a tie between two different words is left alone.
    if (new Set(near).size === 1) out = near[0];
    else out = near.find((w) => w.length === word.length && [...w].sort().join("") === [...word].sort().join("")) ?? near.find((w) => near.every((x) => x === w || x === plural(w))) ?? word;
  }
  if (spelt.size > 2000) spelt.clear();
  spelt.set(word, out);
  return out;
}

const drinkOrDrug = new RegExp(`\\b((?:${[...DRINK_TYPES.map((d) => d.re), ...DRUGS.map((d) => d.re)].join("|")})) x ?(\\d{1,2})\\b`, "g");


/** The words as they should have been typed: lower case, spelt right, contractions with their apostrophes. */
export function tidy(raw: string): string {
  let s = raw.toLowerCase().replace(/[’‘`]/g, "'");
  for (const [re, to] of REPLACE) s = s.replace(re, to);
  s = s.replace(/[a-z]+(?:'[a-z]+)?/g, (w) => (w.includes("'") ? w : spell(w)));
  for (const [re, to] of PHRASES) s = s.replace(re, to);
  s = s.replace(NOUN_S, (all, noun: string) => (PAIRED.test(noun) && !all.includes("'") ? all : `${noun} is `));
  s = s.replace(/\b(it|that|there) is\b/g, "$1's");
  // "coffee x2" is two coffees; "sick x3" and "woke 2x" are times.
  s = s.replace(drinkOrDrug, "$2 $1").replace(timesDrink, "$1 $2").replace(/\b(\d{1,2}) ?x (?=[a-z])/g, (_m, n) => `${n} times `).replace(/\bx ?(\d{1,2})\b/g, "$1 times").replace(/\b(\d{1,2}) ?x\b/g, "$1 times");
  return s.replace(/\s+/g, " ").trim();
}
