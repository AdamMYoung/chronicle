/**
 * Shared symptom vocabulary. Used by the symptom tracker, the conditions
 * library ("explore by symptom") and insights. Ids are stable – never rename
 * an id once released, because users' entries reference them.
 */
export type SymptomGroup =
  | "General"
  | "Pain"
  | "Digestion"
  | "Heart & breathing"
  | "Nerves & senses"
  | "Bladder"
  | "Periods & hormones"
  | "Joints, skin & muscles"
  | "Mood & sleep";

export interface Symptom {
  id: string;
  label: string;
  group: SymptomGroup;
}

export const SYMPTOMS: Symptom[] = [
  // General
  { id: "fatigue", label: "Fatigue / exhaustion", group: "General" },
  { id: "brain-fog", label: "Brain fog", group: "General" },
  { id: "dizziness", label: "Dizziness / light-headed", group: "General" },
  { id: "fainting", label: "Fainting or nearly fainting", group: "General" },
  { id: "fever", label: "High temperature / fever", group: "General" },
  { id: "night-sweats", label: "Night sweats", group: "General" },
  { id: "weight-change", label: "Unexplained weight change", group: "General" },
  { id: "feeling-cold", label: "Feeling cold all the time", group: "General" },
  { id: "hair-loss", label: "Hair loss / thinning", group: "General" },
  { id: "post-exertional-malaise", label: "Crash after activity", group: "General" },

  // Pain
  { id: "headache", label: "Headache", group: "Pain" },
  { id: "migraine", label: "Migraine", group: "Pain" },
  { id: "abdominal-pain", label: "Tummy (abdominal) pain", group: "Pain" },
  { id: "cramping", label: "Cramping", group: "Pain" },
  { id: "pelvic-pain", label: "Pelvic pain", group: "Pain" },
  { id: "back-pain", label: "Back pain", group: "Pain" },
  { id: "widespread-pain", label: "Pain all over", group: "Pain" },
  { id: "chest-pain", label: "Chest pain", group: "Pain" },
  { id: "period-pain", label: "Period pain", group: "Pain" },
  { id: "pain-during-sex", label: "Pain during or after sex", group: "Pain" },

  // Digestion
  { id: "bloating", label: "Bloating", group: "Digestion" },
  { id: "nausea", label: "Nausea", group: "Digestion" },
  { id: "vomiting", label: "Vomiting", group: "Digestion" },
  { id: "diarrhoea", label: "Diarrhoea", group: "Digestion" },
  { id: "constipation", label: "Constipation", group: "Digestion" },
  { id: "bowel-urgency", label: "Urgent need to poo", group: "Digestion" },
  { id: "wind", label: "Wind / gas", group: "Digestion" },
  { id: "reflux", label: "Heartburn / reflux", group: "Digestion" },
  { id: "early-fullness", label: "Feeling full quickly", group: "Digestion" },
  { id: "blood-in-poo", label: "Blood in poo", group: "Digestion" },
  { id: "mucus-in-poo", label: "Mucus in poo", group: "Digestion" },
  { id: "painful-bowel-movements", label: "Pain when pooing", group: "Digestion" },

  // Heart & breathing
  { id: "palpitations", label: "Palpitations", group: "Heart & breathing" },
  { id: "fast-heart-standing", label: "Racing heart when standing", group: "Heart & breathing" },
  { id: "breathlessness", label: "Shortness of breath", group: "Heart & breathing" },

  // Nerves & senses
  { id: "numbness-tingling", label: "Numbness / tingling", group: "Nerves & senses" },
  { id: "muscle-weakness", label: "Muscle weakness", group: "Nerves & senses" },
  { id: "vision-problems", label: "Vision problems", group: "Nerves & senses" },
  { id: "light-sensitivity", label: "Sensitive to light", group: "Nerves & senses" },
  { id: "sound-sensitivity", label: "Sensitive to sound", group: "Nerves & senses" },
  { id: "balance-problems", label: "Balance problems", group: "Nerves & senses" },
  { id: "dry-eyes-mouth", label: "Dry eyes or dry mouth", group: "Nerves & senses" },

  // Bladder
  { id: "frequent-urination", label: "Needing to pee often", group: "Bladder" },
  { id: "bladder-urgency", label: "Sudden urge to pee", group: "Bladder" },
  { id: "bladder-pain", label: "Bladder pain / pain peeing", group: "Bladder" },
  { id: "leaking", label: "Leaking urine", group: "Bladder" },

  // Periods & hormones
  { id: "heavy-periods", label: "Heavy periods", group: "Periods & hormones" },
  { id: "irregular-periods", label: "Irregular or missed periods", group: "Periods & hormones" },
  { id: "pms-mood", label: "Mood changes before period", group: "Periods & hormones" },
  { id: "hot-flushes", label: "Hot flushes", group: "Periods & hormones" },
  { id: "excess-hair", label: "Extra face or body hair", group: "Periods & hormones" },
  { id: "acne", label: "Acne / oily skin", group: "Periods & hormones" },

  // Joints, skin & muscles
  { id: "joint-pain", label: "Joint pain", group: "Joints, skin & muscles" },
  { id: "joint-swelling", label: "Swollen joints", group: "Joints, skin & muscles" },
  { id: "morning-stiffness", label: "Stiffness in the morning", group: "Joints, skin & muscles" },
  { id: "joint-dislocation", label: "Joints slipping out of place", group: "Joints, skin & muscles" },
  { id: "muscle-pain", label: "Muscle pain / aches", group: "Joints, skin & muscles" },
  { id: "easy-bruising", label: "Bruising easily", group: "Joints, skin & muscles" },
  { id: "rash", label: "Rash", group: "Joints, skin & muscles" },
  { id: "mouth-ulcers", label: "Mouth ulcers", group: "Joints, skin & muscles" },
  { id: "pale-skin", label: "Pale skin", group: "Joints, skin & muscles" },
  { id: "cold-fingers", label: "Fingers/toes change colour in cold", group: "Joints, skin & muscles" },

  // Mood & sleep
  { id: "low-mood", label: "Low mood", group: "Mood & sleep" },
  { id: "anxiety", label: "Anxiety", group: "Mood & sleep" },
  { id: "irritability", label: "Irritability", group: "Mood & sleep" },
  { id: "insomnia", label: "Trouble sleeping", group: "Mood & sleep" },
  { id: "unrefreshing-sleep", label: "Waking up unrefreshed", group: "Mood & sleep" },
];

export const SYMPTOM_GROUPS: SymptomGroup[] = [
  "General",
  "Pain",
  "Digestion",
  "Heart & breathing",
  "Nerves & senses",
  "Bladder",
  "Periods & hormones",
  "Joints, skin & muscles",
  "Mood & sleep",
];

const byId = new Map(SYMPTOMS.map((s) => [s.id, s]));

/** Label for a symptom id. Custom symptoms are stored as "custom:Label". */
export function symptomLabel(id: string): string {
  if (id.startsWith("custom:")) return id.slice(7);
  return byId.get(id)?.label ?? id;
}

export function isKnownSymptom(id: string) {
  return byId.has(id);
}

/** Every way of writing a known symptom: its label, its id, and each side of a "Wind / gas" label. */
const byName = new Map<string, string>();
for (const { id, label } of SYMPTOMS) {
  for (const name of [label, id.replace(/-/g, " "), ...label.split(" / ")]) {
    const key = name.trim().toLowerCase();
    if (!byName.has(key)) byName.set(key, id);
  }
}

/** The known symptom written exactly like this ("nausea", "Fatigue"), if there is one. Never a guess. */
export function findSymptom(text: string): string | undefined {
  return byName.get(text.trim().toLowerCase());
}

/** One id for one symptom, so a typed-in "nausea" counts with the listed Nausea. */
export function canonicalSymptom(id: string): string {
  if (!id.startsWith("custom:")) return id;
  const text = id.slice(7).trim();
  return findSymptom(text) ?? `custom:${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** Somewhere that hurts, so its severity is a pain score. Headaches are counted on their own. */
const ALSO_PAIN = new Set(["joint-pain", "muscle-pain", "bladder-pain", "painful-bowel-movements"]);
export const isHeadache = (id: string) => id === "headache" || id === "migraine";
export const isPain = (id: string) => !isHeadache(id) && (byId.get(id)?.group === "Pain" || ALSO_PAIN.has(id));
