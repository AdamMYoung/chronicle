/**
 * Tracker definitions.
 *
 * Every diary in Chronicle is described declaratively here and rendered by
 * the generic <TrackerForm />. To add a new diary, add a definition – no new
 * UI code is needed unless it needs a bespoke field type.
 *
 * The "why" text and references explain what clinicians look for, so users
 * understand why they're being asked to keep the diary.
 */
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BatteryMedium,
  Brain,
  CalendarHeart,
  DoorClosed,
  FlaskConical,
  Droplets,
  HeartPulse,
  Moon,
  BedDouble,
  NotebookPen,
  Pill,
  Smile,
  Soup,
  GlassWater,
  Stethoscope,
  Toilet,
  Zap,
} from "lucide-react";

export type Option = { value: string; label: string; hint?: string };

type BaseField = {
  id: string;
  label: string;
  help?: string;
  required?: boolean;
  /** Optional detail, tucked under "More details" so the form starts short. Opens by itself when it has a value. */
  more?: boolean;
  /** Only show this field when another field has one of these values. */
  showIf?: { field: string; in: string[] };
};

export type Field =
  | (BaseField & {
      type: "scale";
      min?: number;
      max?: number;
      lowLabel?: string;
      highLabel?: string;
    })
  | (BaseField & { type: "single"; options: Option[] })
  | (BaseField & { type: "multi"; options: Option[]; allowCustom?: boolean })
  | (BaseField & { type: "symptoms" })
  | (BaseField & { type: "bristol" })
  | (BaseField & { type: "bodymap" })
  | (BaseField & { type: "headmap" })
  | (BaseField & {
      type: "number";
      unit?: string;
      min?: number;
      max?: number;
      step?: number;
      presets?: number[];
    })
  | (BaseField & { type: "time" })
  | (BaseField & { type: "date" })
  | (BaseField & { type: "text"; placeholder?: string; /** Tap to fill in. Anything else can still be typed. */ suggestions?: string[] })
  | (BaseField & { type: "textarea"; placeholder?: string })
  | (BaseField & { type: "boolean" });

export type Reference = { label: string; url: string; source: "NHS" | "NICE" };

export type TrackerId =
  | "symptom"
  | "food"
  | "drink"
  | "bowel"
  | "headache"
  | "pain"
  | "energy"
  | "sleep"
  | "nap"
  | "period"
  | "bladder"
  | "medication"
  | "standing"
  | "mood"
  | "appointment"
  | "recap"
  | "daily-life"
  | "result";

export interface Tracker {
  id: TrackerId;
  name: string;
  short: string;
  description: string;
  /** Why clinicians ask for this diary. */
  why: string;
  /** How long clinicians typically ask you to keep it. */
  duration?: string;
  icon: LucideIcon;
  /** Tailwind colour token used for dots/badges (see globals.css). */
  color: string;
  fields: Field[];
  /**
   * Whether an entry can apply to the whole day instead of a time. "optional"
   * adds an "All day" switch to the form; "always" means there's only a day.
   */
  allDay?: "optional" | "always";
  /** Field ids that make up the one-line summary of an entry. */
  summary: string[];
  /** Field id used as the "severity" (0–10) of an entry, for charts and calendar heat. */
  severityField?: string;
  /**
   * Repeat a recent entry. `fields` are copied from it, `label` names it on the
   * button. With `oneTap`, tapping saves a new entry straight away (for things
   * logged many times, like medicines or drinks); otherwise it fills in the form.
   */
  repeat?: { fields: string[]; label: string[]; oneTap?: boolean; onlyWhen?: { field: string; in: string[] } };
  /** Offers a start/stop timer, which fills in this number field when it stops. */
  timer?: { field: string; unit: "hours" | "minutes" };
  references: Reference[];
}

/** About someone's care rather than how a day was. Not suggested as things to log daily. */
export const CARE_TRACKERS: TrackerId[] = ["appointment", "result"];

const yesNo: Option[] = [
  { value: "no", label: "No" },
  { value: "yes", label: "Yes" },
];

const impactOptions: Option[] = [
  { value: "none", label: "No impact" },
  { value: "slowed", label: "Slowed me down" },
  { value: "some", label: "Stopped some things" },
  { value: "most", label: "Stopped most things" },
  { value: "all", label: "Couldn't do anything" },
];

export const TRACKERS: Tracker[] = [
  {
    id: "symptom",
    name: "Symptoms",
    short: "Symptom",
    description: "Log any symptom, how bad it was and how it affected your day.",
    why: "GPs look for patterns: how often a symptom happens, how bad it is, what seems to set it off and how much it stops you doing. Showing how it affects your daily life is one of the most useful things you can do.",
    icon: Activity,
    color: "chart-1",
    fields: [
      { id: "symptoms", label: "What are you experiencing?", type: "symptoms", required: true },
      {
        id: "severity",
        label: "How bad is it?",
        type: "scale",
        lowLabel: "Barely noticeable",
        highLabel: "Worst imaginable",
        required: true,
      },
      {
        id: "duration",
        more: true,
        label: "How long has it lasted?",
        type: "single",
        options: [
          { value: "minutes", label: "Minutes" },
          { value: "1-4h", label: "1–4 hours" },
          { value: "4-12h", label: "4–12 hours" },
          { value: "all-day", label: "All day" },
          { value: "ongoing", label: "Days / ongoing" },
        ],
      },
      {
        id: "triggers",
        more: true,
        label: "Anything you think set it off?",
        type: "multi",
        allowCustom: true,
        options: [
          { value: "food", label: "Food or drink" },
          { value: "stress", label: "Stress" },
          { value: "activity", label: "Physical activity" },
          { value: "poor-sleep", label: "Poor sleep" },
          { value: "period", label: "Period / cycle" },
          { value: "standing", label: "Standing up" },
          { value: "weather", label: "Weather" },
          { value: "screen", label: "Screens / bright light" },
          { value: "unknown", label: "No idea" },
        ],
      },
      { id: "impact", label: "Impact on your day", type: "single", options: impactOptions, more: true },
    ],
    summary: ["symptoms", "severity", "impact"],
    repeat: { fields: ["symptoms", "triggers"], label: ["symptoms"] },
    severityField: "severity",
    references: [
      {
        label: "NHS: tiredness and fatigue",
        url: "https://www.nhs.uk/symptoms/tiredness-and-fatigue/",
        source: "NHS",
      },
    ],
  },
  {
    id: "food",
    name: "Food & drink",
    short: "Food",
    description: "What you ate and drank, so it can be matched against symptoms.",
    why: "A food and symptom diary is the usual first step for gut symptoms. NHS advice for IBS suggests keeping one, and dietitians use it to spot possible triggers before trying to cut anything out.",
    duration: "Usually 2–4 weeks",
    icon: Soup,
    color: "chart-2",
    fields: [
      {
        id: "meal",
        label: "Meal",
        type: "single",
        required: true,
        options: [
          { value: "breakfast", label: "Breakfast" },
          { value: "lunch", label: "Lunch" },
          { value: "dinner", label: "Dinner" },
          { value: "snack", label: "Snack" },
          { value: "drink", label: "Drink only" },
        ],
      },
      { id: "items", label: "What did you have?", type: "textarea", placeholder: "e.g. toast with butter, coffee with milk", required: true },
      {
        id: "contains",
        label: "Did it contain any of these?",
        help: "Common triggers. Tick what you know about. It doesn't have to be perfect.",
        type: "multi",
        allowCustom: true,
        options: [
          { value: "gluten", label: "Wheat / gluten" },
          { value: "dairy", label: "Dairy" },
          { value: "caffeine", label: "Caffeine" },
          { value: "alcohol", label: "Alcohol" },
          { value: "spicy", label: "Spicy" },
          { value: "fatty", label: "Fatty / fried" },
          { value: "onion-garlic", label: "Onion / garlic" },
          { value: "beans", label: "Beans / pulses" },
          { value: "sweeteners", label: "Sweeteners" },
          { value: "fizzy", label: "Fizzy drinks" },
          { value: "high-fibre", label: "High fibre / bran" },
          { value: "fruit", label: "Fruit" },
          { value: "eggs", label: "Eggs" },
          { value: "nuts", label: "Nuts" },
          { value: "processed", label: "Processed / ready meal" },
        ],
      },
      {
        id: "portion",
        more: true,
        label: "Portion",
        type: "single",
        options: [
          { value: "small", label: "Small" },
          { value: "normal", label: "Normal" },
          { value: "large", label: "Large" },
        ],
      },
      {
        id: "after",
        more: true,
        label: "How did you feel afterwards?",
        help: "You can come back and fill this in later.",
        type: "multi",
        options: [
          { value: "fine", label: "Fine" },
          { value: "bloating", label: "Bloated" },
          { value: "pain", label: "Tummy pain" },
          { value: "nausea", label: "Nausea" },
          { value: "reflux", label: "Heartburn" },
          { value: "urgency", label: "Needed the toilet" },
          { value: "tired", label: "Tired" },
        ],
      },
    ],
    summary: ["meal", "items", "contains", "after"],
    repeat: { fields: ["meal", "items", "contains", "portion"], label: ["items"] },
    references: [
      {
        label: "NHS: diet and lifestyle for IBS",
        url: "https://www.nhs.uk/conditions/irritable-bowel-syndrome-ibs/diet-lifestyle-and-medicines/",
        source: "NHS",
      },
      { label: "NICE CG61: IBS in adults", url: "https://www.nice.org.uk/guidance/cg61", source: "NICE" },
    ],
  },
  {
    id: "drink",
    name: "Drinks",
    short: "Drinks",
    description: "Water, coffee, tea and other drinks. Quick to log, one tap once you've logged one.",
    why: "How much you drink, and how much caffeine and alcohol, affects bladder symptoms, constipation, headaches and PoTS. NICE advice for IBS is at least 8 cups of fluid a day, mostly water or other drinks without caffeine, and no more than 3 cups of tea or coffee. The NHS says not drinking enough can make PoTS worse.",
    icon: GlassWater,
    color: "chart-3",
    fields: [
      {
        id: "type",
        label: "What did you drink?",
        type: "single",
        required: true,
        options: [
          { value: "water", label: "Water" },
          { value: "coffee", label: "Coffee" },
          { value: "tea", label: "Tea" },
          { value: "decaf", label: "Decaf tea or coffee" },
          { value: "herbal", label: "Herbal tea" },
          { value: "squash", label: "Squash or juice" },
          { value: "fizzy", label: "Fizzy drink" },
          { value: "energy", label: "Energy drink" },
          { value: "electrolytes", label: "Electrolytes" },
          { value: "milk", label: "Milk or milky drink" },
          { value: "alcohol", label: "Alcohol" },
          { value: "other", label: "Other" },
        ],
      },
      {
        id: "amount",
        label: "How much?",
        help: "Roughly is fine: a glass is about 250ml, a mug about 300ml, a can 330ml. For several drinks, give the total.",
        type: "number",
        unit: "ml",
        min: 0,
        max: 3000,
        step: 10,
        presets: [150, 250, 300, 330, 500],
      },
      {
        id: "count",
        label: "How many drinks was that?",
        help: "Leave empty for one. If you're logging a total for the whole day, say how many drinks it covers.",
        type: "number",
        min: 1,
        max: 50,
        step: 1,
        presets: [1, 2, 3, 4, 5],
        more: true,
      },
    ],
    allDay: "optional",
    summary: ["type", "count", "amount"],
    repeat: { fields: ["type", "amount"], label: ["type", "amount"], oneTap: true },
    references: [
      { label: "NICE CG61: IBS in adults (diet and fluids)", url: "https://www.nice.org.uk/guidance/cg61", source: "NICE" },
      { label: "NHS: PoTS", url: "https://www.nhs.uk/conditions/postural-tachycardia-syndrome/", source: "NHS" },
    ],
  },
  {
    id: "bowel",
    name: "Bowel (stool) diary",
    short: "Bowel",
    description: "Each time you open your bowels, using the Bristol Stool Scale.",
    why: "The Bristol Stool Scale gives you and your doctor the same words for describing your poo. NICE guidance for IBS suggests using it. How often you go, how urgently, and any blood or mucus all matter.",
    duration: "Usually 1–2 weeks",
    icon: Toilet,
    color: "chart-3",
    fields: [
      { id: "bristol", label: "Type (Bristol Stool Scale)", type: "bristol", required: true },
      {
        id: "urgency",
        more: true,
        label: "Urgency",
        type: "single",
        options: [
          { value: "none", label: "No rush" },
          { value: "some", label: "Some urgency" },
          { value: "urgent", label: "Had to rush" },
          { value: "accident", label: "Didn't make it" },
        ],
      },
      { id: "straining", label: "Straining", type: "boolean", more: true },
      {
        id: "fingers",
        more: true,
        label: "Needed fingers to help",
        help: "Sometimes called digital assistance. For example, pressing around your bottom or vagina, or using a finger to help empty your bowel. It's common, and doctors ask about it.",
        type: "boolean",
      },
      { id: "incomplete", label: "Felt like I hadn't finished", type: "boolean", more: true },
      {
        id: "blood",
        label: "Any blood?",
        type: "single",
        options: [
          { value: "none", label: "None" },
          { value: "paper", label: "On the paper" },
          { value: "bowl", label: "In the toilet" },
          { value: "mixed", label: "Mixed in / dark" },
        ],
      },
      { id: "mucus", label: "Mucus", type: "boolean", more: true },
      { id: "pain", label: "Pain", type: "scale", lowLabel: "None", highLabel: "Severe", more: true },
    ],
    summary: ["bristol", "urgency", "fingers", "blood"],
    severityField: "pain",
    references: [
      { label: "NICE CG61: IBS in adults", url: "https://www.nice.org.uk/guidance/cg61", source: "NICE" },
      {
        label: "NHS: bleeding from the bottom",
        url: "https://www.nhs.uk/symptoms/bleeding-from-the-bottom-rectal-bleeding/",
        source: "NHS",
      },
    ],
  },
  {
    id: "headache",
    name: "Headache diary",
    short: "Headache",
    description: "Each headache or migraine: when, how long, how bad, what you took.",
    why: "NICE tells doctors to ask for a headache diary for at least 8 weeks. It should cover how often, how long and how bad your headaches are, other symptoms, every medicine you take (including ones you buy yourself), possible triggers and any link to your period.",
    duration: "At least 8 weeks (2 cycles for period-related migraine)",
    icon: Brain,
    color: "chart-4",
    fields: [
      { id: "severity", label: "How painful?", type: "scale", lowLabel: "Mild", highLabel: "Unbearable", required: true },
      { id: "durationHours", label: "How long did it last?", type: "number", unit: "hours", min: 0, max: 168, step: 0.25, presets: [0.5, 1, 2, 4, 8, 24, 48, 72] },
      { id: "location", label: "Where was it?", type: "headmap", help: "Tap each part of your head that hurt. Use the Back view for the back of your head and neck." },
      {
        id: "feel",
        more: true,
        label: "What did it feel like?",
        type: "multi",
        options: [
          { value: "throbbing", label: "Throbbing / pulsing" },
          { value: "pressing", label: "Pressing / tight" },
          { value: "stabbing", label: "Stabbing / sharp" },
          { value: "dull", label: "Dull ache" },
        ],
      },
      {
        id: "with",
        more: true,
        label: "Other symptoms",
        type: "multi",
        options: [
          { value: "aura", label: "Aura (e.g. flashing lights)" },
          { value: "nausea", label: "Nausea" },
          { value: "vomiting", label: "Vomiting" },
          { value: "light", label: "Light hurts" },
          { value: "sound", label: "Noise hurts" },
          { value: "smell", label: "Smells bother me" },
          { value: "movement", label: "Worse with movement" },
          { value: "eye-watering", label: "Red / watery eye" },
          { value: "dizzy", label: "Dizziness" },
        ],
      },
      {
        id: "medClass",
        label: "Painkillers taken",
        help: "NICE tracks painkiller days because taking some medicines on many days a month can cause 'medication overuse headache'.",
        type: "multi",
        options: [
          { value: "none", label: "None" },
          { value: "simple", label: "Paracetamol / aspirin / ibuprofen" },
          { value: "triptan", label: "Triptan" },
          { value: "combination", label: "Combination (e.g. co-codamol)" },
          { value: "opioid", label: "Opioid (e.g. codeine, tramadol)" },
          { value: "other", label: "Other" },
        ],
      },
      { id: "medName", label: "Medicine name & dose", type: "text", placeholder: "e.g. sumatriptan 50mg", showIf: { field: "medClass", in: ["simple", "triptan", "combination", "opioid", "other"] } },
      {
        id: "relief",
        more: true,
        label: "Did it help?",
        type: "single",
        showIf: { field: "medClass", in: ["simple", "triptan", "combination", "opioid", "other"] },
        options: [
          { value: "none", label: "No" },
          { value: "some", label: "A bit" },
          { value: "good", label: "Mostly" },
          { value: "full", label: "Completely" },
        ],
      },
      {
        id: "triggers",
        more: true,
        label: "Possible triggers",
        type: "multi",
        allowCustom: true,
        options: [
          { value: "stress", label: "Stress" },
          { value: "poor-sleep", label: "Poor sleep" },
          { value: "missed-meal", label: "Missed meal" },
          { value: "dehydration", label: "Not drinking enough" },
          { value: "alcohol", label: "Alcohol" },
          { value: "screen", label: "Screens" },
          { value: "weather", label: "Weather" },
          { value: "exercise", label: "Exertion" },
        ],
      },
      { id: "onPeriod", label: "On your period (or due)?", type: "single", options: [...yesNo, { value: "na", label: "Not applicable" }], more: true },
      { id: "impact", label: "Impact on your day", type: "single", options: impactOptions, more: true },
    ],
    summary: ["severity", "location", "durationHours", "medClass"],
    repeat: { fields: ["location", "feel", "with", "medClass", "medName", "triggers"], label: ["location", "medName"] },
    timer: { field: "durationHours", unit: "hours" },
    severityField: "severity",
    references: [
      { label: "NICE CG150: Headaches in over 12s", url: "https://www.nice.org.uk/guidance/cg150", source: "NICE" },
      { label: "NHS: migraine", url: "https://www.nhs.uk/conditions/migraine/", source: "NHS" },
      { label: "NHS: headaches", url: "https://www.nhs.uk/symptoms/headaches/", source: "NHS" },
    ],
  },
  {
    id: "pain",
    name: "Pain diary",
    short: "Pain",
    description: "Where it hurts, how much, what kind of pain, and what helped.",
    why: "Where it hurts, what it feels like and when it happens help doctors tell different causes apart. For example, joint pain that's worse in the morning, or pelvic pain that follows your cycle. Noting what helps shows what you've already tried.",
    icon: Zap,
    color: "chart-5",
    fields: [
      { id: "location", label: "Where does it hurt?", type: "bodymap", required: true },
      { id: "severity", label: "How bad?", type: "scale", lowLabel: "Mild", highLabel: "Worst imaginable", required: true },
      {
        id: "character",
        more: true,
        label: "What kind of pain?",
        type: "multi",
        options: [
          { value: "aching", label: "Aching" },
          { value: "burning", label: "Burning" },
          { value: "stabbing", label: "Stabbing" },
          { value: "shooting", label: "Shooting" },
          { value: "throbbing", label: "Throbbing" },
          { value: "cramping", label: "Cramping" },
          { value: "tingling", label: "Pins & needles" },
          { value: "stiffness", label: "Stiffness" },
        ],
      },
      { id: "swelling", label: "Any swelling?", type: "boolean", more: true },
      {
        id: "when",
        more: true,
        label: "When is it worst?",
        type: "single",
        options: [
          { value: "morning", label: "Mornings" },
          { value: "day", label: "During the day" },
          { value: "evening", label: "Evenings" },
          { value: "night", label: "At night" },
          { value: "constant", label: "Constant" },
        ],
      },
      { id: "helped", label: "What helped (or didn't)?", type: "text", placeholder: "e.g. heat pad helped, paracetamol didn't", more: true },
      { id: "impact", label: "Impact on your day", type: "single", options: impactOptions, more: true },
    ],
    summary: ["location", "severity", "character"],
    repeat: { fields: ["location", "character", "when", "helped"], label: ["location", "character"] },
    severityField: "severity",
    references: [
      { label: "NICE NG193: Chronic pain", url: "https://www.nice.org.uk/guidance/ng193", source: "NICE" },
      { label: "NHS: living with pain", url: "https://www.nhs.uk/live-well/pain/", source: "NHS" },
    ],
  },
  {
    id: "energy",
    name: "Energy & activity",
    short: "Energy",
    description: "Energy levels, activity, brain fog and crashes after effort.",
    why: "For conditions like ME/CFS, NICE recommends 'energy management': learning your own energy limit and staying within it. Logging activity next to crashes, which can come hours or days later, shows the pattern.",
    icon: BatteryMedium,
    color: "chart-2",
    fields: [
      { id: "energy", label: "Energy today", type: "scale", lowLabel: "Nothing left", highLabel: "Full energy", required: true },
      {
        id: "activity",
        label: "How active were you?",
        type: "single",
        options: [
          { value: "bed", label: "Mostly in bed" },
          { value: "rest", label: "Resting at home" },
          { value: "light", label: "Light activity" },
          { value: "moderate", label: "Moderate" },
          { value: "busy", label: "Busy / pushed through" },
        ],
      },
      {
        id: "crash",
        label: "Crash after activity?",
        help: "Symptoms getting worse after physical, mental or social effort, sometimes a day or two later.",
        type: "single",
        options: [
          { value: "none", label: "No" },
          { value: "mild", label: "Mild" },
          { value: "moderate", label: "Moderate" },
          { value: "severe", label: "Severe" },
        ],
      },
      { id: "brainFog", label: "Brain fog", type: "scale", lowLabel: "Clear", highLabel: "Very foggy", more: true },
      { id: "restHours", label: "Time lying down / resting", type: "number", unit: "hours", min: 0, max: 24, step: 0.5, presets: [1, 2, 4, 8, 12], more: true },
    ],
    summary: ["energy", "activity", "crash"],
    references: [
      { label: "NICE NG206: ME/CFS", url: "https://www.nice.org.uk/guidance/ng206", source: "NICE" },
      { label: "NHS: ME/CFS", url: "https://www.nhs.uk/conditions/chronic-fatigue-syndrome-cfs/", source: "NHS" },
    ],
  },
  {
    id: "sleep",
    name: "Night sleep",
    short: "Sleep",
    description: "How long you slept at night, and whether it was refreshing. Naps have their own diary.",
    why: "Waking up unrefreshed is common in many long-term conditions, and a sleep diary is a normal part of checking for insomnia. It also helps explain day-to-day changes in pain, energy and headaches.",
    duration: "Usually 1–2 weeks",
    icon: Moon,
    color: "chart-4",
    fields: [
      { id: "hours", label: "Roughly how long did you sleep?", type: "number", unit: "hours", min: 0, max: 24, step: 0.5, presets: [4, 5, 6, 7, 8, 9, 10], required: true },
      { id: "quality", label: "Sleep quality", type: "scale", lowLabel: "Terrible", highLabel: "Great" },
      { id: "bedtime", label: "Went to bed", type: "time", more: true },
      { id: "waketime", label: "Got up", type: "time", more: true },
      { id: "wakings", label: "Times you woke up", type: "number", min: 0, max: 30, step: 1, presets: [0, 1, 2, 3, 5], more: true },
      {
        id: "refreshed",
        label: "Woke up refreshed?",
        type: "single",
        more: true,
        options: [
          { value: "no", label: "No" },
          { value: "somewhat", label: "Somewhat" },
          { value: "yes", label: "Yes" },
        ],
      },
    ],
    summary: ["hours", "quality", "refreshed"],
    repeat: { fields: ["bedtime", "waketime", "hours"], label: ["bedtime", "waketime"] },
    references: [{ label: "NHS: insomnia", url: "https://www.nhs.uk/conditions/insomnia/", source: "NHS" }],
  },
  {
    id: "nap",
    name: "Naps",
    short: "Naps",
    description: "Daytime naps and rests. One entry per nap, so the count and the lengths add up on their own.",
    why: "Needing to nap in the day, and how long for, helps show how tiring a condition is. It's also useful alongside your night sleep, because a long nap can change how you sleep that night.",
    icon: BedDouble,
    color: "chart-4",
    fields: [
      { id: "minutes", label: "How long was the nap?", type: "number", unit: "mins", min: 1, max: 600, step: 1, presets: [10, 20, 30, 45, 60, 90, 120], required: true },
      {
        id: "refreshed",
        label: "Did it help?",
        type: "single",
        more: true,
        options: [
          { value: "no", label: "No" },
          { value: "somewhat", label: "A bit" },
          { value: "yes", label: "Yes" },
        ],
      },
    ],
    timer: { field: "minutes", unit: "minutes" },
    summary: ["minutes", "refreshed"],
    repeat: { fields: ["minutes"], label: ["minutes"], oneTap: true },
    references: [{ label: "NHS: insomnia", url: "https://www.nhs.uk/conditions/insomnia/", source: "NHS" }],
  },
  {
    id: "period",
    name: "Period & cycle",
    short: "Period",
    description: "Bleeding, pain and symptoms across your cycle.",
    why: "Linking symptoms to your cycle matters for conditions like endometriosis, adenomyosis, PMS and period-related migraine. For heavy bleeding, how often you change pads or tampons and the size of any clots show how heavy it really is.",
    duration: "At least 2–3 cycles",
    icon: CalendarHeart,
    color: "chart-1",
    fields: [
      {
        id: "flow",
        label: "Bleeding today",
        type: "single",
        required: true,
        options: [
          { value: "none", label: "None" },
          { value: "spotting", label: "Spotting" },
          { value: "light", label: "Light" },
          { value: "medium", label: "Medium" },
          { value: "heavy", label: "Heavy" },
          { value: "flooding", label: "Flooding / leaking through" },
        ],
      },
      { id: "changes", label: "Pads/tampons/cup changes today", type: "number", min: 0, max: 50, step: 1, presets: [2, 4, 6, 8, 12], showIf: { field: "flow", in: ["light", "medium", "heavy", "flooding"] } },
      {
        id: "clots",
        more: true,
        label: "Clots",
        type: "single",
        showIf: { field: "flow", in: ["spotting", "light", "medium", "heavy", "flooding"] },
        options: [
          { value: "none", label: "None" },
          { value: "small", label: "Small" },
          { value: "large", label: "Larger than a 10p coin" },
        ],
      },
      { id: "pain", label: "Pain", type: "scale", lowLabel: "None", highLabel: "Severe", more: true },
      {
        id: "symptoms",
        more: true,
        label: "Other symptoms",
        type: "multi",
        allowCustom: true,
        options: [
          { value: "cramps", label: "Cramps" },
          { value: "back-pain", label: "Back pain" },
          { value: "pain-sex", label: "Pain during/after sex" },
          { value: "pain-poo", label: "Pain when pooing" },
          { value: "pain-pee", label: "Pain when peeing" },
          { value: "bloating", label: "Bloating" },
          { value: "fatigue", label: "Fatigue" },
          { value: "mood", label: "Mood changes" },
          { value: "headache", label: "Headache" },
          { value: "breast", label: "Breast tenderness" },
          { value: "dizzy", label: "Dizziness" },
        ],
      },
      { id: "impact", label: "Impact on your day", type: "single", options: impactOptions, more: true },
    ],
    summary: ["flow", "pain", "symptoms"],
    repeat: { fields: ["flow", "symptoms"], label: ["flow", "symptoms"] },
    severityField: "pain",
    references: [
      { label: "NHS: heavy periods", url: "https://www.nhs.uk/conditions/heavy-periods/", source: "NHS" },
      { label: "NHS: endometriosis", url: "https://www.nhs.uk/conditions/endometriosis/", source: "NHS" },
      { label: "NICE NG73: Endometriosis", url: "https://www.nice.org.uk/guidance/ng73", source: "NICE" },
    ],
  },
  {
    id: "bladder",
    name: "Bladder diary",
    short: "Bladder",
    description: "Drinks, trips to the toilet, urgency and leaks.",
    why: "NICE says women seeing a doctor or nurse about bladder leaks for the first time should be asked to keep a bladder diary for at least 3 days. They look at how much you drink, how often you go and how much, how urgent it feels, and any leaks.",
    duration: "At least 3 days",
    icon: Droplets,
    color: "chart-3",
    fields: [
      {
        id: "kind",
        label: "What are you logging?",
        type: "single",
        required: true,
        options: [
          { value: "drink", label: "A drink" },
          { value: "wee", label: "Went for a wee" },
          { value: "leak", label: "A leak" },
        ],
      },
      { id: "drinkType", label: "Drink", type: "text", placeholder: "e.g. tea, water", showIf: { field: "kind", in: ["drink"] } },
      { id: "volume", label: "Amount", help: "Measuring jugs work well for wees. Estimate drinks (a mug is about 300ml).", type: "number", unit: "ml", min: 0, max: 3000, step: 10, presets: [100, 200, 300, 500] },
      {
        id: "urgency",
        more: true,
        label: "How urgent was it?",
        type: "single",
        showIf: { field: "kind", in: ["wee", "leak"] },
        options: [
          { value: "0", label: "0 – no urge" },
          { value: "1", label: "1 – mild" },
          { value: "2", label: "2 – moderate" },
          { value: "3", label: "3 – strong" },
          { value: "4", label: "4 – couldn't hold it" },
        ],
      },
      {
        id: "leakSize",
        more: true,
        label: "Leak size",
        type: "single",
        showIf: { field: "kind", in: ["leak"] },
        options: [
          { value: "drops", label: "Drops" },
          { value: "damp", label: "Damp" },
          { value: "wet", label: "Wet" },
          { value: "soaked", label: "Soaked" },
        ],
      },
      {
        id: "leakCause",
        more: true,
        label: "What was happening?",
        type: "single",
        showIf: { field: "kind", in: ["leak"] },
        options: [
          { value: "effort", label: "Cough / sneeze / exercise" },
          { value: "urge", label: "Couldn't get to the toilet" },
          { value: "none", label: "No obvious reason" },
        ],
      },
      { id: "pain", label: "Pain or burning", type: "boolean", showIf: { field: "kind", in: ["wee"] }, more: true },
    ],
    summary: ["kind", "volume", "urgency", "leakSize"],
    repeat: { fields: ["kind", "drinkType", "volume"], label: ["drinkType", "volume"], oneTap: true, onlyWhen: { field: "kind", in: ["drink"] } },
    references: [
      { label: "NICE QS77: bladder diaries", url: "https://www.nice.org.uk/guidance/qs77", source: "NICE" },
      { label: "NHS: urinary incontinence", url: "https://www.nhs.uk/conditions/urinary-incontinence/", source: "NHS" },
    ],
  },
  {
    id: "medication",
    name: "Medicines & supplements",
    short: "Medicine",
    description: "What you took, why, and whether it helped or caused side effects.",
    why: "Your doctor needs to know everything you've tried, including medicines you buy yourself and supplements. Noting what helped and what caused side effects saves trying the same thing twice.",
    icon: Pill,
    color: "chart-5",
    fields: [
      { id: "name", label: "Medicine or supplement", type: "text", placeholder: "e.g. mebeverine", required: true },
      { id: "dose", label: "Dose", type: "text", placeholder: "e.g. 135mg, or 2 × 500mg" },
      { id: "takenFor", label: "What was it for?", type: "text", placeholder: "e.g. headache" },
      {
        id: "kind",
        more: true,
        label: "Type",
        type: "single",
        options: [
          { value: "prescribed", label: "Prescribed" },
          { value: "otc", label: "Over the counter" },
          { value: "supplement", label: "Supplement" },
        ],
      },
      {
        id: "reason",
        more: true,
        label: "How do you take it?",
        type: "single",
        options: [
          { value: "regular", label: "Regular dose" },
          { value: "as-needed", label: "As needed" },
          { value: "new", label: "Started today" },
          { value: "stopped", label: "Stopped today" },
        ],
      },
      {
        id: "effect",
        more: true,
        label: "Did it help?",
        type: "single",
        options: [
          { value: "too-soon", label: "Too soon to tell" },
          { value: "none", label: "No" },
          { value: "some", label: "A bit" },
          { value: "good", label: "Yes" },
        ],
      },
      { id: "sideEffects", label: "Side effects", type: "text", placeholder: "Any you noticed", more: true },
    ],
    summary: ["name", "dose", "takenFor", "effect"],
    repeat: { fields: ["name", "dose", "kind", "reason"], label: ["name", "dose"], oneTap: true },
    references: [],
  },
  {
    id: "standing",
    name: "Lying & standing heart rate",
    short: "Heart rate",
    description: "Heart rate lying down, then at intervals after standing up.",
    why: "If PoTS is suspected, the NHS says a GP may check your blood pressure and heart rate before and after you stand up, sometimes repeating it (an 'active stand test'). Readings taken at home, with symptoms, are useful to share.",
    icon: HeartPulse,
    color: "chart-1",
    fields: [
      { id: "lying", label: "Lying down (after 5+ minutes resting)", type: "number", unit: "bpm", min: 20, max: 250, step: 1, required: true },
      { id: "stand1", label: "Standing – 1 minute", type: "number", unit: "bpm", min: 20, max: 250, step: 1 },
      { id: "stand3", label: "Standing – 3 minutes", type: "number", unit: "bpm", min: 20, max: 250, step: 1 },
      { id: "stand5", label: "Standing – 5 minutes", type: "number", unit: "bpm", min: 20, max: 250, step: 1 },
      { id: "stand10", label: "Standing – 10 minutes", type: "number", unit: "bpm", min: 20, max: 250, step: 1 },
      { id: "bpLying", label: "Blood pressure lying (optional)", type: "text", placeholder: "e.g. 112/70", more: true },
      { id: "bpStanding", label: "Blood pressure standing (optional)", type: "text", placeholder: "e.g. 115/78", more: true },
      {
        id: "symptoms",
        more: true,
        label: "Symptoms while standing",
        type: "multi",
        options: [
          { value: "dizzy", label: "Dizzy / light-headed" },
          { value: "palpitations", label: "Palpitations" },
          { value: "vision", label: "Blurred / greying vision" },
          { value: "shaky", label: "Shaky" },
          { value: "nausea", label: "Nausea" },
          { value: "colour", label: "Legs/feet turned purple" },
          { value: "had-to-sit", label: "Had to sit down" },
        ],
      },
    ],
    summary: ["lying", "stand10", "symptoms"],
    references: [
      { label: "NHS: PoTS", url: "https://www.nhs.uk/conditions/postural-tachycardia-syndrome/", source: "NHS" },
    ],
  },
  {
    id: "mood",
    name: "Mood & stress",
    short: "Mood",
    description: "How you're feeling in yourself. Stress can be a trigger worth recording.",
    why: "Living with ongoing symptoms is hard, and stress can make many conditions worse. Logging mood next to symptoms shows which comes first, so symptoms aren't just put down to stress.",
    icon: Smile,
    color: "chart-3",
    fields: [
      { id: "mood", label: "Mood", type: "scale", lowLabel: "Very low", highLabel: "Very good", required: true },
      { id: "stress", label: "Stress", type: "scale", lowLabel: "Calm", highLabel: "Very stressed", more: true },
      { id: "anxiety", label: "Anxiety", type: "scale", lowLabel: "None", highLabel: "Severe", more: true },
    ],
    summary: ["mood", "stress"],
    references: [],
  },
  {
    id: "appointment",
    name: "Appointments & tests",
    short: "Appointment",
    description: "Every appointment, test, referral and what was said.",
    why: "A record of who you've seen, what was tested and what was decided helps a lot when symptoms have gone on for a long time. It also shows when a promised follow-up or result hasn't happened.",
    icon: Stethoscope,
    color: "chart-4",
    fields: [
      {
        id: "kind",
        label: "Type",
        type: "single",
        required: true,
        options: [
          { value: "gp", label: "GP" },
          { value: "nurse", label: "Nurse / pharmacist" },
          { value: "specialist", label: "Specialist / hospital" },
          { value: "urgent", label: "A&E / urgent care / 111" },
          { value: "test", label: "Test or scan" },
          { value: "other", label: "Other" },
        ],
      },
      { id: "with", label: "Who did you see?", type: "text", placeholder: "e.g. Dr Patel, gastroenterology" },
      { id: "reason", label: "What was it about?", type: "textarea", more: true },
      { id: "outcome", label: "What was said or decided?", type: "textarea" },
      { id: "tests", label: "Tests ordered or results", type: "textarea", placeholder: "e.g. bloods (FBC, coeliac screen), stool sample", more: true },
      { id: "followUp", label: "Follow-up date (if any)", type: "date", more: true },
      {
        id: "heard",
        more: true,
        label: "Did you feel listened to?",
        type: "single",
        options: [
          { value: "yes", label: "Yes" },
          { value: "partly", label: "Partly" },
          { value: "no", label: "No" },
        ],
      },
    ],
    summary: ["kind", "with", "outcome"],
    references: [
      {
        label: "NHS: access your NHS account and records",
        url: "https://www.nhs.uk/nhs-app/account/",
        source: "NHS",
      },
    ],
  },
  {
    id: "recap",
    name: "End-of-day recap",
    short: "Recap",
    description: "Rate your day in a few taps before bed: how it was overall, energy, mood, sleep and pain.",
    why: "How a day felt overall is hard to remember a week later. A quick rating each evening gives you and your doctor a simple line to look at, and it fills gaps on days you didn't log anything else.",
    icon: NotebookPen,
    color: "chart-5",
    allDay: "always",
    fields: [
      { id: "overall", label: "How was today overall?", type: "scale", lowLabel: "Terrible", highLabel: "Great", required: true },
      { id: "energy", label: "Energy", type: "scale", lowLabel: "Nothing left", highLabel: "Full energy" },
      { id: "mood", label: "Mood", type: "scale", lowLabel: "Very low", highLabel: "Very good" },
      { id: "sleepQuality", label: "Last night's sleep", type: "scale", lowLabel: "Terrible", highLabel: "Great" },
      { id: "pain", label: "Pain today", type: "scale", lowLabel: "None", highLabel: "Worst" },
    ],
    summary: ["overall", "energy", "mood", "pain"],
    references: [],
  },
  {
    id: "daily-life",
    name: "Daily life",
    short: "Daily life",
    description: "What you couldn't do, had to cancel, or needed help with.",
    why: "\"Off work four days and needed help to wash\" tells a doctor more than a pain score. How symptoms affect your days is a big part of deciding what happens next, and it's easy to forget once a bad week has passed.",
    icon: DoorClosed,
    color: "chart-2",
    allDay: "always",
    fields: [
      {
        id: "missed",
        label: "What did you miss or cut short?",
        type: "multi",
        required: true,
        allowCustom: true,
        options: [
          { value: "work", label: "Work or study" },
          { value: "plans", label: "Plans with people" },
          { value: "housework", label: "Housework or cooking" },
          { value: "caring", label: "Looking after others" },
          { value: "exercise", label: "Exercise" },
          { value: "errands", label: "Shopping or errands" },
          { value: "washing", label: "Washing or dressing" },
          { value: "leaving-home", label: "Leaving the house" },
        ],
      },
      { id: "hours", label: "Hours of work or study missed", type: "number", unit: "hours", min: 0, max: 24, step: 0.5, presets: [1, 2, 4, 8], showIf: { field: "missed", in: ["work"] } },
      {
        id: "help",
        label: "Did you need help with anything?",
        type: "multi",
        options: [
          { value: "washing", label: "Washing or dressing" },
          { value: "food", label: "Making food or eating" },
          { value: "moving", label: "Moving around at home" },
          { value: "travel", label: "Getting somewhere" },
          { value: "medicines", label: "Taking medicines" },
          { value: "caring", label: "Looking after others" },
        ],
      },
      { id: "words", label: "In your own words", type: "textarea", placeholder: "e.g. missed my sister's birthday, spent the day in bed", more: true },
    ],
    summary: ["missed", "hours", "help"],
    references: [],
  },
  {
    id: "result",
    name: "Test results",
    short: "Test result",
    description: "Numbers from blood and other tests, with the lab's own range, so you can see them over time.",
    why: "Results often come from different places and years apart. Keeping them together with the range printed next to them makes it easy to ask about a change. What they mean for you is a question for your doctor.",
    icon: FlaskConical,
    color: "chart-3",
    allDay: "always",
    fields: [
      {
        id: "name",
        label: "Which test?",
        type: "text",
        required: true,
        placeholder: "e.g. ferritin",
        suggestions: ["Ferritin", "Haemoglobin", "Vitamin B12", "Vitamin D", "TSH", "CRP", "HbA1c", "Calprotectin"],
      },
      { id: "value", label: "Result", type: "number", min: 0, step: 0.001 },
      { id: "unit", label: "Unit", type: "text", placeholder: "e.g. ug/L, as printed" },
      { id: "low", label: "Lab's range: from", help: "The range printed next to your result. Labs differ, so copy yours.", type: "number", min: 0, step: 0.001 },
      { id: "high", label: "Lab's range: to", type: "number", min: 0, step: 0.001 },
      { id: "words", label: "Result in words", type: "text", placeholder: "e.g. negative, no further action", more: true },
    ],
    summary: ["name", "value", "unit", "words"],
    repeat: { fields: ["name", "unit", "low", "high"], label: ["name"] },
    references: [{ label: "NHS: access your NHS account and records", url: "https://www.nhs.uk/nhs-app/account/", source: "NHS" }],
  },
];

export const TRACKER_MAP = Object.fromEntries(TRACKERS.map((t) => [t.id, t])) as Record<TrackerId, Tracker>;

export function getTracker(id: string): Tracker | undefined {
  return TRACKER_MAP[id as TrackerId];
}

export function fieldOptionLabel(field: Field, value: string): string {
  if ("options" in field) {
    const opt = field.options.find((o) => o.value === value);
    if (opt) return opt.label;
  }
  if (value.startsWith("custom:")) return value.slice(7);
  return value;
}

export const BRISTOL: { type: number; label: string; meaning: string }[] = [
  { type: 1, label: "Separate hard lumps", meaning: "Constipation" },
  { type: 2, label: "Lumpy and sausage-shaped", meaning: "Mild constipation" },
  { type: 3, label: "Sausage-shaped with cracks", meaning: "Typical" },
  { type: 4, label: "Smooth, soft sausage", meaning: "Typical" },
  { type: 5, label: "Soft blobs with clear edges", meaning: "Lacking fibre" },
  { type: 6, label: "Mushy with ragged edges", meaning: "Mild diarrhoea" },
  { type: 7, label: "Watery, no solid pieces", meaning: "Diarrhoea" },
];
