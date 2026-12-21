/**
 * Word lists for the voice logger. Everything the parser "knows" is in this
 * file or in parse.ts as plain data and regular expressions. To teach it a new
 * word, add it here.
 */

/** Words for how bad something is (0 to 10), strongest first. */
export const SEVERITY_WORDS: [RegExp, number][] = [
  [/\b(?:unbearable|excruciating|agony|agonising|agonizing|worst ever|worst)\b/, 10],
  [/\b(?:(?:really|very|extremely|incredibly|so) (?:bad|painful|severe|intense)|severe|terrible|awful|horrible|horrendous|dreadful|intense|debilitating)\b/, 9],
  [/\b(?:really|very|extremely|incredibly)\b/, 8],
  [/\b(?:quite bad|pretty bad|fairly bad|bad|nasty|rough|painful|strong|sharp)\b/, 7],
  [/\b(?:moderate|medium|middling|so-so)\b/, 5],
  [/\b(?:mild|manageable|a little|a bit|slight|minor|niggling)\b/, 3],
];

/** Energy, mood, sleep and day ratings: higher is better. */
export const POSITIVE_WORDS: [RegExp, number][] = [
  [/\b(?:no energy|zero energy|nothing left|wiped out|wiped|exhausted|drained|shattered|dead on my feet|knackered|worn out|miserable|terrible|awful|dreadful|horrible)\b/, 1],
  [/\b(?:(?:really|very|extremely) (?:low|tired|bad|poor|down)|depressed|dreadful)\b/, 2],
  [/\b(?:low|tired|fatigued|sluggish|flat|down|sad|rubbish|rough|bad|poor|tough|hard|difficult|blue)\b/, 3],
  [/\b(?:so-so|okay|ok|fine|average|alright|all right|medium|middling)\b/, 5],
  [/\b(?:decent|good|better|nice|happy|cheerful|calm|positive|upbeat)\b/, 7],
  [/\b(?:great|excellent|brilliant|fantastic|wonderful|full of energy|buzzing|high|best)\b/, 9],
];

export const DRINK_TYPES: { type: string; re: string; ml: number; needsQty?: boolean }[] = [
  { type: "decaf", re: "decaf(?:feinated)?(?: (?:coffee|tea))?", ml: 300 },
  { type: "herbal", re: "(?:herbal|peppermint|camomile|chamomile|fruit|green|ginger) tea|herbal", ml: 300 },
  { type: "energy", re: "energy drink|red bull|monster|lucozade", ml: 330 },
  { type: "coffee", re: "coffee|espresso|latte|cappuccino|flat white|americano|mocha|cold brew", ml: 300 },
  { type: "tea", re: "tea|cuppa|brew", ml: 300 },
  { type: "water", re: "water|sparkling water", ml: 250 },
  { type: "squash", re: "squash|juice|cordial|smoothie", ml: 250 },
  { type: "fizzy", re: "cola|coke|pepsi|lemonade|fizzy drink|soda|irn bru|tonic", ml: 330 },
  { type: "milk", re: "milk|hot chocolate|milkshake|cocoa", ml: 250, needsQty: true },
  { type: "alcohol", re: "beer|lager|ale|wine|prosecco|champagne|gin|vodka|whisky|whiskey|rum|cider|cocktail|spirits?|alcohol|g and t|gin and tonic", ml: 330 },
];

export const DRINK_CONTAINERS: Record<string, number> = {
  glass: 250, glasses: 250, mug: 300, mugs: 300, cup: 300, cups: 300, bottle: 500, bottles: 500, can: 330, cans: 330, pint: 568, pints: 568,
};
export const VOLUME_UNITS: Record<string, number> = { litre: 1000, litres: 1000, liter: 1000, liters: 1000, l: 1000, ml: 1 };

export const DRUGS: { re: string; name: string; kind?: "otc" | "prescribed" | "supplement"; headacheClass?: "simple" | "triptan" | "combination" | "opioid" }[] = [
  { re: "ibuprofen|nurofen", name: "Ibuprofen", kind: "otc", headacheClass: "simple" },
  { re: "paracetamol|panadol|calpol", name: "Paracetamol", kind: "otc", headacheClass: "simple" },
  { re: "aspirin", name: "Aspirin", kind: "otc", headacheClass: "simple" },
  { re: "naproxen", name: "Naproxen", kind: "otc", headacheClass: "simple" },
  { re: "co-?codamol", name: "Co-codamol", kind: "prescribed", headacheClass: "combination" },
  { re: "codeine|tramadol|morphine|oxycodone", name: "", kind: "prescribed", headacheClass: "opioid" },
  { re: "sumatriptan|rizatriptan|zolmitriptan|eletriptan|triptan", name: "", kind: "prescribed", headacheClass: "triptan" },
  { re: "mebeverine|buscopan|peppermint oil|loperamide|imodium|omeprazole|lansoprazole|gaviscon|gabapentin|pregabalin|amitriptyline|propranolol|fludrocortisone|ivabradine|levothyroxine|metformin|prednisolone|hydroxychloroquine|methotrexate|naltrexone|cetirizine|loratadine|antihistamines?", name: "", kind: "prescribed" },
  { re: "vitamin [a-z]\\d*|iron tablets?|iron|magnesium|zinc|b12|omega ?3|fish oil|probiotics?|melatonin|electrolytes?|salt tablets?", name: "", kind: "supplement" },
];

export const SYMPTOM_TERMS: [RegExp, string][] = [
  [/\bchest pain\b|\bpain in my chest\b|\btight chest\b|\bchest tightness\b/, "chest-pain"],
  [/\bfaint(?:ed|ing)?\b|\bblack(?:ed)? out\b|\bpassed out\b/, "fainting"],
  [/\bnausea\b|\bnauseous\b|\bfeel(?:ing)? sick\b|\bfelt sick\b|\bqueasy\b/, "nausea"],
  [/\bvomit(?:ed|ing)?\b|\bthrew up\b|\bthrowing up\b|\bbeen sick\b|\bwas sick\b/, "vomiting"],
  [/\bdizz(?:y|iness)\b|\blight-?headed\b/, "dizziness"],
  [/\bbloat(?:ed|ing)\b/, "bloating"],
  [/\bpalpitations?\b|\bracing heart\b|\bheart (?:was )?racing\b|\bheart pounding\b/, "palpitations"],
  [/\bbrain fog\b|\bfoggy\b/, "brain-fog"],
  [/\bdiarrh?oea\b/, "diarrhoea"],
  [/\bconstipat(?:ed|ion)\b/, "constipation"],
  [/\bheartburn\b|\breflux\b|\bindigestion\b/, "reflux"],
  [/\bbreathless(?:ness)?\b|\bshort of breath\b|\bshortness of breath\b/, "breathlessness"],
  [/\bnumb(?:ness)?\b|\btingling\b|\bpinsandneedles\b/, "numbness-tingling"],
  [/\bfever\b|\bhigh temperature\b|\bfeverish\b/, "fever"],
  [/\bnight sweats?\b/, "night-sweats"],
  [/\brash\b/, "rash"],
  [/\bwind\b|\bgassy\b/, "wind"],
  [/\bjoint pain\b|\bachy joints\b/, "joint-pain"],
  [/\bmuscle (?:pain|aches?)\b|\bachy muscles\b/, "muscle-pain"],
  [/\bhot flush(?:es)?\b/, "hot-flushes"],
  [/\bsensitive to light\b|\blight sensitivity\b/, "light-sensitivity"],
  [/\bpee(?:ing)? (?:a lot|often|loads)\b|\bneeding to pee\b/, "frequent-urination"],
];

export const FOODS =
  "toast|bread|sandwich(?:es)?|pasta|rice|pizza|cereal|porridge|soup|salad|curry|eggs?|omelette|chips|burgers?|steak|chicken|fish|cheese|yog(?:h)?urt|banana|apple|fruit|biscuits?|cake|chocolate|crisps|pie|sausages?|bacon|beans|noodles|takeaway|ready meal|stir fry|lasagne|wraps?|bagels?|muffins?|pancakes?|nuts|oats|kebab|fajitas?|sushi|potatoes?|vegetables?|veg|roast|stew|fry-up|crumpets?|croissants?|ice cream|pudding|jacket potato|cheese on toast|beans on toast";

export const FOOD_CONTAINS: [RegExp, string][] = [
  [/\b(?:bread|toast|pasta|sandwich(?:es)?|pizza|cereal|wheat|biscuits?|cake|wraps?|bagels?|muffins?|pancakes?|noodles|pie|lasagne|crumpets?|croissants?)\b/, "gluten"],
  [/\b(?:milk|cheese|yog(?:h)?urt|cream|butter|ice cream)\b/, "dairy"],
  [/\b(?:curry|spicy|chilli)\b/, "spicy"],
  [/\b(?:chips|burgers?|fried|fry-up|kebab|takeaway)\b/, "fatty"],
  [/\beggs?\b|\bomelette\b/, "eggs"],
  [/\bnuts?\b|\bpeanuts?\b/, "nuts"],
  [/\b(?:banana|apple|fruit)\b/, "fruit"],
  [/\b(?:beans|lentils)\b/, "beans"],
  [/\bready meal\b/, "processed"],
];

export const BODY_PARTS: { re: RegExp; id: string; sided?: boolean; plural?: RegExp }[] = [
  { re: /\bupper back\b|\bshoulder blades?\b/, id: "upper-back" },
  { re: /\blower back\b|\bback\b(?! of (?:my |the )?(?:head|neck|thigh|leg))/, id: "lower-back" },
  { re: /\bback of (?:my |the )?neck\b/, id: "neck-back" },
  { re: /\bback of (?:my |the )?(?:thigh|leg)s?\b|\bhamstrings?\b/, id: "back-thigh", sided: true, plural: /\bthighs\b|\blegs\b|\bhamstrings\b/ },
  { re: /\bneck\b/, id: "neck" },
  { re: /\bchest\b/, id: "chest" },
  { re: /\bupper tummy\b|\bupper stomach\b|\bstomach\b/, id: "tummy-upper" },
  { re: /\blower tummy\b|\blower stomach\b|\btummy\b|\bbelly\b|\babdomen\b|\babdominal\b/, id: "tummy-lower" },
  { re: /\bpelvis\b|\bpelvic\b|\bgroin\b/, id: "pelvis" },
  { re: /\bshoulders?\b/, id: "shoulder", sided: true, plural: /\bshoulders\b/ },
  { re: /\bupper arms?\b|\barms?\b|\bbiceps?\b/, id: "upper-arm", sided: true, plural: /\barms\b/ },
  { re: /\bforearms?\b|\belbows?\b/, id: "forearm", sided: true, plural: /\bforearms\b|\belbows\b/ },
  { re: /\bhands?\b|\bwrists?\b|\bfingers?\b|\bthumbs?\b/, id: "hand", sided: true, plural: /\bhands\b|\bwrists\b|\bfingers\b/ },
  { re: /\bhips?\b/, id: "hip", sided: true, plural: /\bhips\b/ },
  { re: /\bthighs?\b|\bquads?\b/, id: "thigh", sided: true, plural: /\bthighs\b|\bquads\b/ },
  { re: /\bknees?\b/, id: "knee", sided: true, plural: /\bknees\b/ },
  { re: /\bshins?\b/, id: "shin", sided: true, plural: /\bshins\b/ },
  { re: /\bcalf\b|\bcalves\b/, id: "calf", sided: true, plural: /\bcalves\b/ },
  { re: /\bfoot\b|\bfeet\b|\bankles?\b|\btoes?\b|\bheels?\b/, id: "foot", sided: true, plural: /\bfeet\b|\bankles\b|\btoes\b/ },
  { re: /\bbuttocks?\b|\bbum\b/, id: "buttock", sided: true },
  { re: /\bjoints\b/, id: "joints" },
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
