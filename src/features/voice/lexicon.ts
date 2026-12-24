/**
 * Word lists for the voice logger. Everything the parser "knows" is in this
 * file or in parse.ts as plain data and regular expressions. To teach it a new
 * word, add it here.
 */

/** Words for how bad something is (0 to 10), strongest first. */
export const SEVERITY_WORDS: [RegExp, number][] = [
  [/\b(?:unbearable|excruciating|agony|agonising|agonizing|worst ever|worst|off the scale)\b/, 10],
  [/\b(?:(?:really|very|extremely|incredibly|so) (?:bad|painful|severe|intense)|very much|severe|terrible|awful|horrible|horrendous|dreadful|intense|debilitating)\b/, 9],
  [/\b(?:really|very|extremely|incredibly)\b/, 8],
  [/\b(?:quite bad|pretty bad|fairly bad|bad|nasty|rough|painful|strong|sharp|killing me|banging)\b/, 7],
  [/\b(?:moderate|medium|middling|so-so)\b/, 5],
  [/\b(?:mild|manageable|a little|a bit|slight|minor|niggling)\b/, 3],
];

/** Energy, mood, sleep and day ratings: higher is better. */
export const POSITIVE_WORDS: [RegExp, number][] = [
  [/\b(?:no energy|zero energy|nothing left|wiped out|wiped|exhausted|drained|shattered|dead on my feet|knackered|worn out|cream crackered|dead on (?:my|me) feet|running on empty|wrecked|wiped|zonked|on the floor|miserable|terrible|awful|dreadful|horrible)\b/, 1],
  [/\b(?:(?:really|very|extremely) (?:low|tired|bad|poor|down)|depressed|dreadful|teary|tearful|in tears)\b/, 2],
  [/\b(?:low|tired|fatigued|sluggish|flat|down|sad|rubbish|rough|bad|poor|tough|hard|difficult|blue|fed up)\b/, 3],
  [/\b(?:so-so|okay|ok|fine|average|alright|all right|medium|middling)\b/, 5],
  [/\b(?:decent|good|better|nice|happy|cheerful|calm|positive|upbeat)\b/, 7],
  [/\b(?:great|excellent|brilliant|fantastic|wonderful|full of energy|buzzing|high|best|amazing|lovely)\b/, 9],
];

/**
 * Drinks by kind. `words` are the singular forms people say; plurals are made
 * from them (see `plural`). Order matters: "decaf coffee" must be tried as decaf
 * before coffee, "cold brew" as coffee before "brew" is tea.
 */
export const DRINK_TYPES: { type: string; words: string[]; ml: number; needsQty?: boolean; re: string }[] = (
  [
    { type: "decaf", words: ["decaf", "decaffeinated", "decaf coffee", "decaf tea", "decaffeinated coffee", "decaffeinated tea"], ml: 300 },
    { type: "herbal", words: ["herbal tea", "peppermint tea", "camomile tea", "chamomile tea", "fruit tea", "green tea", "ginger tea", "herbal"], ml: 300 },
    { type: "energy", words: ["energy drink", "red bull", "monster", "lucozade", "relentless"], ml: 330 },
    { type: "electrolytes", words: ["electrolyte", "electrolyte drink", "electrolyte water", "rehydration drink"], ml: 250 },
    { type: "coffee", words: ["coffee", "espresso", "latte", "cappuccino", "flat white", "americano", "mocha", "cold brew", "macchiato", "frappe"], ml: 300 },
    { type: "tea", words: ["tea", "cuppa", "brew", "earl grey"], ml: 300 },
    { type: "water", words: ["water", "sparkling water"], ml: 250 },
    { type: "squash", words: ["squash", "juice", "cordial", "smoothie"], ml: 250 },
    { type: "fizzy", words: ["cola", "coke", "pepsi", "lemonade", "fizzy drink", "soda", "irn bru", "tonic", "pop", "fanta", "sprite"], ml: 330 },
    { type: "milk", words: ["milk", "hot chocolate", "milkshake", "cocoa"], ml: 250, needsQty: true },
    { type: "alcohol", words: ["beer", "lager", "ale", "wine", "prosecco", "champagne", "gin", "vodka", "whisky", "whiskey", "rum", "cider", "cocktail", "spirit", "alcohol", "g and t", "gin and tonic"], ml: 330 },
  ] as Omit<(typeof DRINK_TYPES)[number], "re">[]
).map((d) => ({ ...d, re: [...d.words].sort((a, b) => b.length - a.length).join("|") + "|" + [...d.words].sort((a, b) => b.length - a.length).map(plural).join("|") }));

/** "coffee" to "coffees", "glass" to "glasses", "flat white" to "flat whites". */
export function plural(word: string) {
  return /(?:s|x|ch|sh)$/.test(word) ? `${word}es` : `${word}s`;
}

/** Every number word up to ninety-nine, so the tagger is never left guessing whether "five" is a number. */
export const NUMBER_WORDS =
  "zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety";

/** Verbs for taking a medicine, in any form (took, taken, taking, popped...). */
/** Verbs for eating and drinking, in any form (ate, eaten, snacked on, drank...). */
export const EAT_VERBS = ["eat", "have", "snack", "munch", "grab", "finish"];
export const DRINK_VERBS = ["have", "drink", "sip", "finish", "swig"];

export const TOOK_VERBS = ["take", "have", "pop", "swallow", "use", "apply", "inject", "need"];

/** Words that turn the next few words into something that did not happen: "no coffee", "cut out tea". */
export const NEGATORS = ["no", "not", "never", "without", "hardly any", "barely", "cut out", "avoid", "avoiding", "avoided", "stopped", "skipped", "skip"];

export const DRINK_CONTAINERS: Record<string, number> = {
  glass: 250, glasses: 250, mug: 300, mugs: 300, cup: 300, cups: 300, bottle: 500, bottles: 500, can: 330, cans: 330, pint: 568, pints: 568,
};
export const VOLUME_UNITS: Record<string, number> = { litre: 1000, litres: 1000, liter: 1000, liters: 1000, l: 1000, ml: 1 };

type DrugEntry = { words: string[]; name: string; kind?: "otc" | "prescribed" | "supplement"; headacheClass?: "simple" | "triptan" | "combination" | "opioid" };
/**
 * Medicines and supplements people name. `name` is what the entry is called; empty means
 * "say it the way it was said, capitalised". `words` are the ways to say it, one tag each.
 */
const DRUG_LIST: DrugEntry[] = [
  // Has codeine in it, so it is not the same as ibuprofen.
  { words: ["nurofen plus"], name: "Nurofen Plus", kind: "otc", headacheClass: "combination" },
  { words: ["ibuprofen", "nurofen"], name: "Ibuprofen", kind: "otc", headacheClass: "simple" },
  { words: ["paracetamol", "panadol", "calpol"], name: "Paracetamol", kind: "otc", headacheClass: "simple" },
  { words: ["aspirin"], name: "Aspirin", kind: "otc", headacheClass: "simple" },
  { words: ["naproxen"], name: "Naproxen", kind: "otc", headacheClass: "simple" },
  { words: ["co-codamol", "cocodamol", "co codamol"], name: "Co-codamol", kind: "prescribed", headacheClass: "combination" },
  { words: ["imodium", "immodium"], name: "Imodium", kind: "otc" },
  { words: ["codeine", "tramadol", "morphine", "oxycodone"], name: "", kind: "prescribed", headacheClass: "opioid" },
  { words: ["sumatriptan", "rizatriptan", "zolmitriptan", "eletriptan", "triptan"], name: "", kind: "prescribed", headacheClass: "triptan" },
  { words: ["almotriptan", "naratriptan", "frovatriptan"], name: "", kind: "prescribed", headacheClass: "triptan" },
  { words: ["dihydrocodeine", "fentanyl", "buprenorphine", "tapentadol", "oramorph"], name: "", kind: "prescribed", headacheClass: "opioid" },
  { words: ["co-dydramol", "co dydramol", "solpadeine", "zapain"], name: "", kind: "prescribed", headacheClass: "combination" },
  {
    words: ["buscopan", "peppermint oil", "loperamide", "gaviscon", "rennie", "cetirizine", "loratadine", "fexofenadine", "piriton", "antihistamine", "laxative", "senna", "dulcolax", "fybogel", "laxido", "dioralyte", "antacid", "pepto bismol", "nytol", "voltarol", "ibuprofen gel", "cough syrup", "lemsip"],
    name: "",
    kind: "otc",
  },
  {
    // Common UK prescriptions: pain and nerves, gut, heart, mood and sleep, joints and immune, hormones, breathing, bladder, other.
    words: [
      "mebeverine", "gabapentin", "pregabalin", "amitriptyline", "nortriptyline", "duloxetine", "topiramate", "candesartan", "baclofen", "tizanidine", "diazepam", "celecoxib", "etoricoxib", "diclofenac", "meloxicam", "mefenamic acid", "tranexamic acid", "naltrexone", "low dose naltrexone",
      "omeprazole", "lansoprazole", "pantoprazole", "esomeprazole", "famotidine", "domperidone", "metoclopramide", "cyclizine", "prochlorperazine", "ondansetron", "hyoscine", "macrogol", "movicol", "linaclotide", "prucalopride", "colestyramine", "mesalazine", "pentasa", "budesonide", "creon",
      "propranolol", "bisoprolol", "atenolol", "ivabradine", "fludrocortisone", "midodrine", "amlodipine", "ramipril", "lisinopril", "losartan", "atorvastatin", "simvastatin", "clopidogrel", "apixaban", "rivaroxaban", "warfarin", "furosemide", "bendroflumethiazide",
      "sertraline", "citalopram", "escitalopram", "fluoxetine", "paroxetine", "venlafaxine", "mirtazapine", "trazodone", "bupropion", "quetiapine", "olanzapine", "lithium", "lamotrigine", "levetiracetam", "zopiclone", "promethazine", "methylphenidate", "elvanse",
      "methotrexate", "hydroxychloroquine", "sulfasalazine", "azathioprine", "leflunomide", "prednisolone", "steroid", "adalimumab", "humira", "infliximab", "biologic", "colchicine", "allopurinol", "alendronic acid",
      "levothyroxine", "metformin", "insulin", "gliclazide", "oestrogen", "progesterone", "utrogestan", "hrt", "norethisterone", "desogestrel", "mini pill", "contraceptive pill", "testosterone",
      "inhaler", "salbutamol", "ventolin", "montelukast", "antibiotic", "amoxicillin", "doxycycline", "nitrofurantoin", "trimethoprim", "mirabegron", "solifenacin", "tamsulosin", "botox",
    ],
    name: "",
    kind: "prescribed",
  },
  {
    words: ["vitamin a", "vitamin b", "vitamin c", "vitamin d", "vitamin e", "vitamin k", "vitamin b6", "vitamin b12", "vitamin d3", "multivitamin", "iron tablet", "iron", "ferrous sulphate", "ferrous fumarate", "folic acid", "folate", "magnesium", "calcium", "zinc", "b12", "omega 3", "omega3", "fish oil", "cod liver oil", "turmeric", "glucosamine", "evening primrose oil", "probiotic", "melatonin", "electrolyte tablet", "salt tablet", "cbd oil"],
    name: "",
    kind: "supplement",
  },
];
const alternatives = (words: string[]) => [...words].sort((a, b) => b.length - a.length).flatMap((w) => [w, plural(w)]).map((w) => w.replace(/[-]/g, "-?").replace(/ /g, "\\s?")).join("|");
export const DRUGS: (DrugEntry & { re: string })[] = DRUG_LIST.map((d) => ({ ...d, re: alternatives(d.words) }));

/**
 * Symptoms by what people say. Each phrase is a compromise match: `{faint}` is any form of
 * the verb ("fainted", "fainting"), several words are matched in order, `(a|b)` is either.
 */
export const SYMPTOM_TERMS: { id: string; say: string[]; /** Plain spellings the fuzzy pass may match, when `say` holds roots. */ forms?: string[] }[] = [
  { id: "chest-pain", say: ["chest pain", "pain in my chest", "tight chest", "chest tightness", "chest feels tight", "chest is tight", "tightness in my chest"] },
  { id: "fainting", say: ["{faint}", "{black} out", "{pass} out"], forms: ["fainted", "fainting"] },
  { id: "nausea", say: ["nausea", "nauseous", "{feel} sick", "{feel} really sick", "{feel} so sick", "{feel} very sick", "{feel} too sick", "{feel} quite sick", "{feel} proper sick", "{feel} pretty sick", "{feel} a bit sick", "sicky", "queasy", "nauseated"] },
  { id: "vomiting", say: ["{vomit}", "{throw} up", "been sick", "was sick", "being sick", "{puke}"], forms: ["vomiting", "vomited"] },
  { id: "dizziness", say: ["dizzy", "dizziness", "light headed", "lightheaded", "light-headed", "woozy", "room is spinning", "room was spinning", "vertigo"] },
  { id: "bloating", say: ["{bloat}"], forms: ["bloated", "bloating"] },
  { id: "palpitations", say: ["palpitation", "palpitations", "racing heart", "heart racing", "heart was racing", "heart is racing", "heart pounding", "heart is pounding", "heart was pounding", "heart going mad", "heart is going mad", "heart going crazy", "heart fluttering", "heart is fluttering"] },
  { id: "brain-fog", say: ["brain fog", "brain is foggy", "foggy", "fuzzy headed"] },
  { id: "diarrhoea", say: ["diarrhoea", "diarrhea", "the runs", "the trots", "upset stomach", "upset tummy"] },
  { id: "constipation", say: ["constipated", "constipation"] },
  { id: "reflux", say: ["heartburn", "reflux", "indigestion", "acid coming up"] },
  { id: "breathlessness", say: ["breathless", "breathlessness", "short of breath", "shortness of breath", "out of breath", "can't catch my breath", "wheezy"] },
  { id: "numbness-tingling", say: ["numb", "numbness", "tingling", "pinsandneedles"] },
  { id: "fever", say: ["fever", "high temperature", "feverish", "hot and shivery"] },
  { id: "night-sweats", say: ["night sweat", "night sweats", "woke up soaked", "woke up drenched"] },
  { id: "rash", say: ["rash", "hives"] },
  { id: "wind", say: ["trapped wind", "bad wind", "wind is", "wind really bad", "wind bad", "wind terrible", "wind awful", "gassy", "farting"] },
  { id: "joint-pain", say: ["joint pain", "achy joints"] },
  { id: "muscle-pain", say: ["muscle pain", "muscle aches", "muscle ache", "achy muscles"] },
  { id: "hot-flushes", say: ["hot flush", "hot flushes"] },
  { id: "light-sensitivity", say: ["sensitive to light", "light sensitivity", "light is hurting", "light hurts", "lights hurt", "light hurting my eyes", "light is hurting my eyes"] },
  { id: "frequent-urination", say: ["pee a lot", "peeing a lot", "pee often", "peeing often", "pee loads", "peeing loads", "needing to pee"] },
];

/** Words for the headache diary, which the fuzzy pass also listens for ("migrane"). */
export const HEADACHE_WORDS = ["headache", "migraine"];

/** Foods people name. Plurals are made from these (see `plural`), so "sandwich" also covers "sandwiches". */
export const FOOD_WORDS = [
  "toast", "bread", "sandwich", "pasta", "rice", "pizza", "cereal", "porridge", "soup", "salad", "curry", "curries", "egg", "omelette", "chip", "burger", "steak", "chicken", "fish", "cheese",
  "yoghurt", "yogurt", "banana", "apple", "fruit", "biscuit", "cake", "chocolate", "crisps", "pie", "sausage", "bacon", "beans", "noodles", "takeaway", "ready meal", "stir fry", "lasagne", "wrap",
  "bagel", "muffin", "pancake", "nuts", "oats", "kebab", "fajita", "sushi", "potato", "potatoes", "vegetable", "veg", "roast", "stew", "fry-up", "crumpet", "croissant", "ice cream", "pudding",
  "jacket potato", "cheese on toast", "beans on toast", "naan", "chippy tea", "chinese", "pastry", "sausage roll", "crackers", "cracker", "hummus", "avocado", "tomato", "tomatoes", "mushroom", "spaghetti", "bolognese", "risotto", "tuna", "salmon", "beef", "lamb", "pork", "ham", "turkey", "gravy", "mash", "peas", "orange", "grapes", "berries", "strawberries", "blueberries", "pear", "melon", "peanut butter",
  "jam", "butter", "honey", "granola", "muesli", "weetabix", "sweets", "doughnut", "flapjack", "cookie", "brownie", "mince pie", "roast dinner", "scone", "tofu", "lentil", "chickpea", "chilli", "burrito", "taco", "quiche", "pitta", "smoothie bowl", "protein bar", "cereal bar", "fried chicken", "nuggets",
];

export const FOOD_CONTAINS: [RegExp, string][] = [
  [/\b(?:bread|toast|pasta|sandwich(?:es)?|pizza|cereal|wheat|biscuits?|cake|wraps?|bagels?|muffins?|pancakes?|noodles|pie|lasagne|crumpets?|croissants?|naan|pastry|sausage rolls?|crackers?|spaghetti|weetabix|doughnuts?|cookies?|scones?|pitta|burritos?|quiche)\b/, "gluten"],
  [/\b(?:milk|cheese|yog(?:h)?urt|cream|butter|ice cream)\b/, "dairy"],
  [/\b(?:curry|spicy|chilli)\b/, "spicy"],
  [/\b(?:chips|burgers?|fried|fry-up|kebab|takeaway|chippy|nuggets|sausage rolls?)\b/, "fatty"],
  [/\beggs?\b|\bomelette\b/, "eggs"],
  [/\bnuts?\b|\bpeanuts?\b/, "nuts"],
  [/\b(?:bananas?|apples?|fruit|grapes|(?:straw|blue|rasp)?berries|melon|pears?|oranges?(?! juice))\b/, "fruit"],
  [/\b(?:beans|lentils?|chickpeas?|hummus)\b/, "beans"],
  [/\bready meal\b/, "processed"],
];

export const BODY_PARTS: { re: RegExp; id: string; sided?: boolean; plural?: RegExp }[] = [
  { re: /\bupper back\b|\bshoulder blades?\b/, id: "upper-back" },
  { re: /\blower back\b|\bback\b(?! (?:of (?:my |the )?(?:head|neck|thigh|leg|hand|knee)|to\b|home|from|again|together|then|later|late|and forth|in (?:bed|work|hospital)|on (?:the|my) (?:sofa|bed|loo|toilet)))/, id: "lower-back" },
  { re: /\bback of (?:my |the )?neck\b/, id: "neck-back" },
  { re: /\bback of (?:my |the )?(?:thigh|leg)s?\b|\bhamstrings?\b/, id: "back-thigh", sided: true, plural: /\bthighs\b|\blegs\b|\bhamstrings\b/ },
  { re: /\bneck\b/, id: "neck" },
  { re: /\bchest\b/, id: "chest" },
  { re: /\bupper tummy\b|\bupper stomach\b|\bstomach\b|\bguts?\b/, id: "tummy-upper" },
  { re: /\blower tummy\b|\blower stomach\b|\btummy\b|\bbelly\b|\babdomen\b|\babdominal\b/, id: "tummy-lower" },
  { re: /\bpelvis\b|\bpelvic\b|\bgroin\b/, id: "pelvis" },
  { re: /\bshoulders?\b/, id: "shoulder", sided: true, plural: /\bshoulders\b/ },
  { re: /\bupper arms?\b|\barms?\b|\bbiceps?\b/, id: "upper-arm", sided: true, plural: /\barms\b/ },
  { re: /\bforearms?\b|\belbows?\b/, id: "forearm", sided: true, plural: /\bforearms\b|\belbows\b/ },
  { re: /\bhands?\b(?! side)|\bwrists?\b|\bfingers?\b|\bthumbs?\b/, id: "hand", sided: true, plural: /\bhands\b|\bwrists\b|\bfingers\b/ },
  { re: /\bhips?\b/, id: "hip", sided: true, plural: /\bhips\b/ },
  { re: /\bthighs?\b|\bquads?\b|\blegs?\b/, id: "thigh", sided: true, plural: /\bthighs\b|\bquads\b|\blegs\b/ },
  { re: /\bknees?\b/, id: "knee", sided: true, plural: /\bknees\b/ },
  { re: /\bshins?\b/, id: "shin", sided: true, plural: /\bshins\b/ },
  { re: /\bcalf\b|\bcalves\b/, id: "calf", sided: true, plural: /\bcalves\b/ },
  { re: /\bfoot\b|\bfeet\b|\bankles?\b|\btoes?\b|\bheels?\b/, id: "foot", sided: true, plural: /\bfeet\b|\bankles\b|\btoes\b/ },
  { re: /\bbuttocks?\b|\bbum\b/, id: "buttock", sided: true },
  { re: /\bjoints?\b/, id: "joints" },
  { re: /\ball over\b|\beverywhere\b|\bwhole body\b/, id: "all-over" },
];

export const HEAD_PARTS: { re: RegExp; id: string; sided?: boolean }[] = [
  { re: /\bbehind (?:my |the )?(?:left |right )?eyes?\b|\beyes?\b/, id: "eye", sided: true },
  { re: /\btemples?\b/, id: "temple", sided: true },
  { re: /\bcheeks?\b|\bsinus(?:es)?\b/, id: "sinus", sided: true },
  { re: /\bjaw\b/, id: "jaw", sided: true },
  { re: /\bbase of (?:my |the )?skull\b/, id: "skull-base", sided: true },
  { re: /\bback of (?:my |the )?head\b|\bback of it\b/, id: "back-head", sided: true },
  { re: /\bneck\b/, id: "neck", sided: true },
  { re: /\bforehead\b|\bfront of (?:my |the )?head\b/, id: "forehead" },
  { re: /\btop of (?:my |the )?head\b|\bcrown\b/, id: "top" },
  { re: /\btight band\b|\bband around\b/, id: "band" },
  { re: /\bwhole head\b|\ball over my head\b|\bwhole of my head\b/, id: "whole" },
];
