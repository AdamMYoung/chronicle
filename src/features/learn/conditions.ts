/**
 * Conditions library.
 *
 * Summaries are written in our own words and every page links to the NHS
 * page it is based on, so people can read the authoritative source. NHS and
 * NICE URLs are checked in CI by `npm run check:links`.
 *
 * This is signposting, not diagnosis: we never score, rank or estimate how
 * likely a condition is. Many conditions share symptoms.
 */
import type { TrackerId } from "@/lib/trackers";

export type Link = { label: string; url: string };

export type Category =
  | "Gut & digestion"
  | "Periods, hormones & pelvic health"
  | "Pain & fatigue"
  | "Joints & immune system"
  | "Heart & circulation"
  | "Brain & nerves"
  | "Blood & thyroid"
  | "Bladder";

export interface Condition {
  slug: string;
  name: string;
  aka?: string[];
  category: Category;
  summary: string;
  symptoms: string[];
  trackers: TrackerId[];
  /** What to record to make an appointment more useful. */
  record: string[];
  /** Tests people commonly hear about (not a checklist). */
  tests: string[];
  /** Questions people may want to ask. */
  ask: string[];
  /** An important tip – e.g. a test needing preparation. */
  tip?: string;
  nhs: Link[];
  nice?: Link[];
  support?: Link[];
}

const nhs = (path: string, label: string): Link => ({ label, url: `https://www.nhs.uk/${path}` });
const nice = (code: string, label: string): Link => ({ label: `NICE ${code.toUpperCase()}: ${label}`, url: `https://www.nice.org.uk/guidance/${code}` });

export const CONDITIONS: Condition[] = [
  // ---------- Gut & digestion ----------
  {
    slug: "ibs",
    name: "Irritable bowel syndrome (IBS)",
    aka: ["IBS"],
    category: "Gut & digestion",
    summary:
      "A common, long-term condition affecting the gut. Symptoms like tummy pain, bloating, diarrhoea and constipation tend to come and go in flare-ups. There's no single test for IBS. It's usually diagnosed from your symptoms once other conditions have been ruled out.",
    symptoms: ["abdominal-pain", "bloating", "diarrhoea", "constipation", "bowel-urgency", "wind", "mucus-in-poo", "fatigue", "nausea"],
    trackers: ["food", "drink", "bowel", "symptom"],
    record: [
      "When tummy pain happens and whether it eases after a poo",
      "How often you go and the Bristol stool type each time",
      "What you ate in the hours before a flare",
      "Whether symptoms link to stress or your period",
    ],
    tests: ["Blood tests, including for coeliac disease", "A stool test for gut inflammation (faecal calprotectin), to help rule out inflammatory bowel disease"],
    ask: [
      "Have coeliac disease and inflammatory bowel disease been ruled out?",
      "Could I be referred to a dietitian?",
      "What symptoms should make me come back sooner?",
    ],
    nhs: [nhs("conditions/irritable-bowel-syndrome-ibs/", "IBS"), nhs("conditions/irritable-bowel-syndrome-ibs/getting-diagnosed/", "Getting diagnosed with IBS")],
    nice: [nice("cg61", "IBS in adults")],
    support: [{ label: "The IBS Network", url: "https://www.theibsnetwork.org" }, { label: "Guts UK", url: "https://gutscharity.org.uk" }],
  },
  {
    slug: "coeliac-disease",
    name: "Coeliac disease",
    category: "Gut & digestion",
    summary:
      "An autoimmune condition where eating gluten (found in wheat, barley and rye) makes the immune system damage the lining of the small intestine. It can cause gut symptoms, tiredness and problems absorbing nutrients, and is treated with a lifelong gluten-free diet.",
    symptoms: ["diarrhoea", "bloating", "abdominal-pain", "wind", "fatigue", "weight-change", "mouth-ulcers", "rash", "pale-skin", "numbness-tingling"],
    trackers: ["food", "bowel", "symptom"],
    record: ["Gut symptoms and tiredness over a few weeks", "How much gluten you're eating day to day", "Any rashes, mouth ulcers or weight change"],
    tests: ["A blood test for coeliac antibodies", "If positive, referral for a biopsy of the gut lining (via endoscopy)"],
    ask: ["Can I have a coeliac blood test?", "I've already cut down on gluten. What should I do before the test?"],
    tip: "Keep eating gluten until testing is finished. NICE advises eating some gluten in more than one meal every day for at least 6 weeks before the blood test, otherwise the result may be wrong.",
    nhs: [nhs("conditions/coeliac-disease/", "Coeliac disease"), nhs("conditions/coeliac-disease/diagnosis/", "Diagnosing coeliac disease")],
    nice: [nice("ng20", "Coeliac disease")],
    support: [{ label: "Coeliac UK", url: "https://www.coeliac.org.uk" }],
  },
  {
    slug: "crohns-disease",
    name: "Crohn's disease",
    aka: ["IBD", "Inflammatory bowel disease"],
    category: "Gut & digestion",
    summary:
      "A lifelong condition where parts of the digestive system become inflamed. It's one of the two main types of inflammatory bowel disease (IBD). Symptoms often come in flare-ups and can include diarrhoea, tummy pain, tiredness and weight loss.",
    symptoms: ["diarrhoea", "abdominal-pain", "blood-in-poo", "fatigue", "weight-change", "mouth-ulcers", "fever", "joint-pain"],
    trackers: ["bowel", "symptom", "food"],
    record: ["How many times a day you go, and whether you wake at night to go", "Any blood or mucus", "Weight changes and tiredness"],
    tests: ["Blood tests", "A stool test for inflammation (faecal calprotectin)", "Colonoscopy or other camera tests", "Scans such as MRI"],
    ask: ["Could this be inflammatory bowel disease rather than IBS?", "Can I have a faecal calprotectin test?"],
    nhs: [nhs("conditions/crohns-disease/", "Crohn's disease")],
    nice: [nice("ng129", "Crohn's disease")],
    support: [{ label: "Crohn's & Colitis UK", url: "https://www.crohnsandcolitis.org.uk" }],
  },
  {
    slug: "ulcerative-colitis",
    name: "Ulcerative colitis",
    aka: ["IBD", "UC"],
    category: "Gut & digestion",
    summary:
      "A long-term condition where the large bowel (colon and rectum) becomes inflamed and develops ulcers. Typical symptoms are diarrhoea, often with blood or mucus, and needing to go urgently.",
    symptoms: ["diarrhoea", "blood-in-poo", "mucus-in-poo", "bowel-urgency", "abdominal-pain", "fatigue", "weight-change"],
    trackers: ["bowel", "symptom"],
    record: ["Frequency, urgency and any accidents", "Blood or mucus each time", "Tiredness, weight change and joint pain"],
    tests: ["Blood tests", "A stool test for inflammation (faecal calprotectin)", "Colonoscopy or sigmoidoscopy"],
    ask: ["Can I be referred to a gastroenterologist?", "What should I do if I have a flare?"],
    nhs: [nhs("conditions/ulcerative-colitis/", "Ulcerative colitis"), nhs("symptoms/bleeding-from-the-bottom-rectal-bleeding/", "Bleeding from the bottom")],
    nice: [nice("ng130", "Ulcerative colitis")],
    support: [{ label: "Crohn's & Colitis UK", url: "https://www.crohnsandcolitis.org.uk" }],
  },
  {
    slug: "gastroparesis",
    name: "Gastroparesis",
    category: "Gut & digestion",
    summary: "A condition where the stomach takes longer than usual to empty food into the intestines. It can cause feeling full quickly, nausea, vomiting and bloating.",
    symptoms: ["early-fullness", "nausea", "vomiting", "bloating", "abdominal-pain", "reflux", "weight-change"],
    trackers: ["food", "symptom"],
    record: ["How soon you feel full and how much you managed to eat", "Nausea and vomiting, and how long after eating", "Which meal sizes and textures you tolerate"],
    tests: ["A gastric emptying test", "Endoscopy to rule out a blockage", "Blood tests"],
    ask: ["Could my stomach be emptying slowly?", "Could a dietitian help with meal sizes and textures?"],
    nhs: [nhs("conditions/gastroparesis/", "Gastroparesis")],
    support: [{ label: "Guts UK", url: "https://gutscharity.org.uk" }],
  },
  {
    slug: "diverticular-disease",
    name: "Diverticular disease",
    category: "Gut & digestion",
    summary: "Small bulges (diverticula) form in the wall of the large intestine. They often cause no symptoms, but can cause tummy pain (often on the lower left), bloating and changes in bowel habit. If they become inflamed or infected it's called diverticulitis.",
    symptoms: ["abdominal-pain", "bloating", "constipation", "diarrhoea", "blood-in-poo", "fever"],
    trackers: ["bowel", "food", "pain"],
    record: ["Where the pain is and how long it lasts", "Bowel changes and any blood", "Fibre in your diet"],
    tests: ["Colonoscopy", "CT scan"],
    ask: ["Is this diverticular disease or something else?", "What signs mean I should get urgent help?"],
    nhs: [nhs("conditions/diverticular-disease-and-diverticulitis/", "Diverticular disease and diverticulitis")],
  },
  {
    slug: "food-intolerance",
    name: "Food intolerance",
    category: "Gut & digestion",
    summary:
      "When your body has difficulty digesting certain foods, causing symptoms like bloating, tummy pain or diarrhoea, usually a few hours after eating. It's different from a food allergy, which involves the immune system and can be serious.",
    symptoms: ["bloating", "abdominal-pain", "diarrhoea", "wind", "nausea", "rash"],
    trackers: ["food", "symptom", "bowel"],
    record: ["Everything you eat and drink, with timings", "Symptoms and how long after eating they start", "Portion sizes, as some intolerances depend on the amount"],
    tests: ["An avoid-then-reintroduce diet, ideally with a dietitian", "Some blood or breath tests depending on the suspected food"],
    ask: ["Could I see a dietitian before cutting foods out?", "Should coeliac disease be ruled out first?"],
    nhs: [nhs("conditions/food-intolerance/", "Food intolerance"), nhs("conditions/food-allergy/", "Food allergy")],
  },

  // ---------- Periods, hormones & pelvic health ----------
  {
    slug: "endometriosis",
    name: "Endometriosis",
    category: "Periods, hormones & pelvic health",
    summary:
      "Tissue similar to the lining of the womb grows in other places, such as the ovaries, fallopian tubes and around the pelvis. It can cause severe period pain, pelvic pain, pain during sex and when going to the toilet, and fatigue. It is common but often takes years to diagnose.",
    symptoms: ["pelvic-pain", "period-pain", "pain-during-sex", "painful-bowel-movements", "bladder-pain", "heavy-periods", "fatigue", "bloating", "low-mood"],
    trackers: ["period", "pain", "bowel", "symptom"],
    record: [
      "Pain by day of your cycle, for at least 2–3 cycles",
      "Pain with sex, pooing or peeing",
      "Days off work or school and things you had to cancel",
      "Every painkiller and hormonal treatment you've tried, and whether it helped",
    ],
    tests: ["A pelvic examination", "Ultrasound or MRI scan", "Laparoscopy (keyhole surgery), which can confirm endometriosis"],
    ask: [
      "If my scan is normal, could I still have endometriosis?",
      "Could I be referred to a gynaecologist?",
      "What can I try for pain in the meantime?",
    ],
    tip: "Endometriosis UK's 2025 survey found the average time to diagnosis in the UK is over 9 years. A clear diary showing the pattern and impact of your pain can help you push for referral.",
    nhs: [nhs("conditions/endometriosis/", "Endometriosis")],
    nice: [nice("ng73", "Endometriosis")],
    support: [{ label: "Endometriosis UK", url: "https://www.endometriosis-uk.org" }],
  },
  {
    slug: "adenomyosis",
    name: "Adenomyosis",
    category: "Periods, hormones & pelvic health",
    summary: "Tissue that normally lines the womb grows into the muscle wall of the womb. It can cause heavy, painful periods and pelvic pain.",
    symptoms: ["heavy-periods", "period-pain", "pelvic-pain", "pain-during-sex", "bloating"],
    trackers: ["period", "pain"],
    record: ["How heavy your bleeding is (product changes, clots, flooding)", "Pain through your cycle", "Impact on work and daily life"],
    tests: ["Ultrasound scan", "MRI scan"],
    ask: ["Could adenomyosis explain my heavy, painful periods?", "What treatment options are there?"],
    nhs: [nhs("conditions/adenomyosis/", "Adenomyosis")],
  },
  {
    slug: "heavy-periods",
    name: "Heavy periods",
    category: "Periods, hormones & pelvic health",
    summary:
      "Heavy menstrual bleeding is common and can have a big effect on daily life. The NHS describes signs such as changing a pad or tampon every 1–2 hours, needing two products at once, periods lasting more than 7 days or passing clots larger than about 2.5cm. It can sometimes be caused by conditions like fibroids, adenomyosis or endometriosis.",
    symptoms: ["heavy-periods", "fatigue", "breathlessness", "pale-skin", "period-pain"],
    trackers: ["period", "symptom"],
    record: ["Product changes per day and any flooding", "Size of clots", "Days missed or activities avoided", "Tiredness or breathlessness"],
    tests: ["Blood test for anaemia", "Ultrasound scan"],
    ask: ["Could I be anaemic?", "What's causing the heavy bleeding, and what treatment options are there?"],
    nhs: [nhs("conditions/heavy-periods/", "Heavy periods")],
    nice: [nice("ng88", "Heavy menstrual bleeding")],
  },
  {
    slug: "pmos",
    name: "PMOS (polycystic ovary syndrome, PCOS)",
    aka: ["PCOS", "Polycystic ovary syndrome", "Polyendocrine metabolic ovarian syndrome"],
    category: "Periods, hormones & pelvic health",
    summary:
      "A common condition affecting how the ovaries work and how the body handles hormones. The NHS now calls it polyendocrine metabolic ovarian syndrome (PMOS); you'll still hear PCOS. Signs include irregular periods, extra face or body hair, acne and difficulty with weight.",
    symptoms: ["irregular-periods", "excess-hair", "acne", "weight-change", "hair-loss", "low-mood"],
    trackers: ["period", "symptom"],
    record: ["Dates of every period over several months", "Skin and hair changes", "Weight changes"],
    tests: ["Blood tests for hormone levels", "Ultrasound scan of the ovaries"],
    ask: ["Could my irregular periods be PMOS/PCOS?", "Are there any longer-term health checks I should have?"],
    nhs: [nhs("conditions/polyendocrine-metabolic-ovarian-syndrome-pmos/", "PMOS (PCOS)")],
    support: [{ label: "Verity", url: "https://www.verity-pmos.org.uk" }],
  },
  {
    slug: "pms",
    name: "Premenstrual syndrome (PMS) and PMDD",
    aka: ["PMS", "PMDD"],
    category: "Periods, hormones & pelvic health",
    summary:
      "Physical and emotional symptoms in the days or weeks before a period that ease once it starts. Premenstrual dysphoric disorder (PMDD) is a severe form with intense mood symptoms. Tracking across cycles shows whether symptoms follow this pattern.",
    symptoms: ["pms-mood", "irritability", "low-mood", "anxiety", "bloating", "fatigue", "headache"],
    trackers: ["period", "mood", "symptom"],
    record: ["Mood and symptoms every day for at least 2 cycles", "Period start dates, so the timing pattern is clear"],
    tests: ["Usually diagnosed from a symptom diary over a few cycles"],
    ask: ["Does my diary show a premenstrual pattern?", "What treatment options are there for PMS or PMDD?"],
    nhs: [nhs("conditions/pre-menstrual-syndrome/", "Premenstrual syndrome")],
  },
  {
    slug: "menopause",
    name: "Perimenopause and menopause",
    category: "Periods, hormones & pelvic health",
    summary:
      "Perimenopause is when hormone levels start to change before periods stop, often in your 40s but sometimes earlier. Symptoms can include changes to periods, hot flushes, poor sleep, low mood, anxiety, brain fog and joint aches.",
    symptoms: ["hot-flushes", "night-sweats", "irregular-periods", "low-mood", "anxiety", "brain-fog", "insomnia", "joint-pain", "fatigue"],
    trackers: ["period", "symptom", "sleep", "mood"],
    record: ["Period dates and changes", "Hot flushes and night sweats", "Sleep, mood and concentration"],
    tests: ["Often diagnosed from symptoms if you're over 45", "Blood tests may be used if you're younger"],
    ask: ["Could my symptoms be perimenopause?", "What are my options, including HRT?"],
    nhs: [nhs("conditions/menopause-and-perimenopause/", "Menopause and perimenopause")],
    nice: [nice("ng23", "Menopause")],
  },

  // ---------- Pain & fatigue ----------
  {
    slug: "fibromyalgia",
    name: "Fibromyalgia",
    category: "Pain & fatigue",
    summary:
      "A long-term condition that causes pain all over the body, often with extreme tiredness, poor sleep and problems with memory and concentration ('fibro fog'). There's no specific test, so it's diagnosed from symptoms after other causes have been considered.",
    symptoms: ["widespread-pain", "fatigue", "unrefreshing-sleep", "brain-fog", "muscle-pain", "headache", "morning-stiffness", "low-mood"],
    trackers: ["pain", "sleep", "energy", "symptom"],
    record: ["Where the pain is, and whether it's all over your body", "Sleep and whether it's refreshing", "Fatigue and concentration problems", "What makes it better or worse"],
    tests: ["Blood tests to rule out other conditions, such as thyroid problems or inflammatory arthritis"],
    ask: ["What else has been ruled out?", "Could I be referred to a pain or rheumatology service?"],
    nhs: [nhs("conditions/fibromyalgia/", "Fibromyalgia")],
    nice: [nice("ng193", "Chronic pain")],
    support: [{ label: "Fibromyalgia Action UK", url: "https://www.fmauk.org" }],
  },
  {
    slug: "me-cfs",
    name: "ME/CFS (chronic fatigue syndrome)",
    aka: ["ME", "CFS", "Chronic fatigue syndrome"],
    category: "Pain & fatigue",
    summary:
      "A long-term condition with many symptoms, the most common being extreme tiredness. The main sign is that symptoms get worse after physical or mental activity, often a day or more later. This is called post-exertional malaise.",
    symptoms: ["fatigue", "post-exertional-malaise", "unrefreshing-sleep", "brain-fog", "muscle-pain", "joint-pain", "headache", "dizziness", "sound-sensitivity", "light-sensitivity"],
    trackers: ["energy", "sleep", "symptom"],
    record: ["Daily activity: physical, mental and social", "Crashes, and how long after activity they started", "Sleep quality", "How long symptoms have gone on"],
    tests: ["Blood and urine tests to rule out other causes"],
    ask: ["Could this be ME/CFS?", "Could I be referred to a specialist ME/CFS service?", "How should I manage my energy in the meantime?"],
    tip: "NICE says graded exercise therapy should not be offered for ME/CFS. Its guidance focuses on energy management, which means staying within your energy limit.",
    nhs: [nhs("conditions/chronic-fatigue-syndrome-cfs/", "ME/CFS")],
    nice: [nice("ng206", "ME/CFS")],
    support: [{ label: "ME Association", url: "https://meassociation.org.uk" }],
  },
  {
    slug: "long-covid",
    name: "Long COVID",
    aka: ["Post-COVID syndrome"],
    category: "Pain & fatigue",
    summary: "When symptoms of COVID-19 last longer than 12 weeks. Common symptoms include extreme tiredness, breathlessness, problems with memory and concentration, and heart palpitations.",
    symptoms: ["fatigue", "breathlessness", "brain-fog", "palpitations", "insomnia", "joint-pain", "dizziness", "post-exertional-malaise", "chest-pain"],
    trackers: ["energy", "symptom", "standing", "sleep"],
    record: ["When you had COVID and when symptoms started", "Energy and crashes after activity", "Heart rate lying and standing if you feel dizzy"],
    tests: ["Blood tests", "Chest X-ray, heart and lung checks depending on symptoms"],
    ask: ["Can I be referred to a long COVID service?"],
    nhs: [nhs("conditions/long-covid/", "Long COVID")],
    nice: [nice("ng188", "Long-term effects of COVID-19")],
  },

  // ---------- Brain & nerves ----------
  {
    slug: "migraine",
    name: "Migraine",
    category: "Brain & nerves",
    summary:
      "A moderate or severe headache, often throbbing on one side of the head, that can come with nausea and sensitivity to light or sound. Some people get an aura first, such as flashing lights. Migraines can be linked to periods.",
    symptoms: ["migraine", "headache", "nausea", "vomiting", "light-sensitivity", "sound-sensitivity", "vision-problems", "dizziness"],
    trackers: ["headache", "drink", "period", "sleep"],
    record: [
      "Every headache for at least 8 weeks: how often, how long, how bad",
      "Other symptoms before, during and after",
      "All medicines taken, including over-the-counter",
      "Possible triggers and links to your period",
    ],
    tests: ["Usually no tests are needed. Diagnosis is based on your history and diary"],
    ask: ["Would preventive treatment help me?", "Am I at risk of medication overuse headache?"],
    nhs: [nhs("conditions/migraine/", "Migraine"), nhs("symptoms/headaches/", "Headaches")],
    nice: [nice("cg150", "Headaches in over 12s")],
    support: [{ label: "The Migraine Trust", url: "https://migrainetrust.org" }],
  },
  {
    slug: "multiple-sclerosis",
    name: "Multiple sclerosis (MS)",
    aka: ["MS"],
    category: "Brain & nerves",
    summary:
      "A condition affecting the brain and spinal cord that can cause a wide range of symptoms, such as problems with vision, numbness or tingling, muscle weakness, balance, fatigue and bladder problems. Symptoms often come and go.",
    symptoms: ["vision-problems", "numbness-tingling", "muscle-weakness", "balance-problems", "fatigue", "frequent-urination", "bladder-urgency", "brain-fog"],
    trackers: ["symptom", "energy", "bladder"],
    record: ["Each new or unusual symptom, when it started and how long it lasted", "Which parts of the body were affected", "Any episodes that came and went"],
    tests: ["Neurological examination", "MRI scan", "Sometimes a lumbar puncture"],
    ask: ["Could I be referred to a neurologist?"],
    nhs: [nhs("conditions/multiple-sclerosis/", "Multiple sclerosis")],
    nice: [nice("ng220", "Multiple sclerosis")],
    support: [{ label: "MS Society", url: "https://www.mssociety.org.uk" }],
  },

  // ---------- Heart & circulation ----------
  {
    slug: "pots",
    name: "Postural tachycardia syndrome (PoTS)",
    aka: ["PoTS", "POTS"],
    category: "Heart & circulation",
    summary:
      "Your heart rate increases a lot after getting up from sitting or lying down, often making you feel dizzy or light-headed. Symptoms tend to improve when you sit or lie down again.",
    symptoms: ["fast-heart-standing", "dizziness", "palpitations", "fainting", "fatigue", "brain-fog", "nausea", "breathlessness", "chest-pain"],
    trackers: ["standing", "drink", "symptom", "energy"],
    record: ["Heart rate lying down and at intervals after standing", "Symptoms when upright and whether lying down helps", "Situations that make it worse (heat, long standing, after meals)"],
    tests: ["Heart rate and blood pressure lying and standing (active stand test)", "ECG and other heart tests", "Tilt table test"],
    ask: ["Could you do a lying and standing heart rate test?", "Could I be referred to a specialist?"],
    tip: "Only do a home stand test if it feels safe. Have someone with you, and sit down if you feel faint.",
    nhs: [nhs("conditions/postural-tachycardia-syndrome/", "PoTS"), nhs("symptoms/dizziness/", "Dizziness")],
    support: [{ label: "PoTS UK", url: "https://www.potsuk.org" }],
  },
  {
    slug: "raynauds",
    name: "Raynaud's",
    category: "Heart & circulation",
    summary: "Fingers and toes change colour and feel numb or painful in the cold or when stressed, because blood flow is temporarily reduced. It can sometimes be linked to autoimmune conditions.",
    symptoms: ["cold-fingers", "numbness-tingling", "feeling-cold"],
    trackers: ["symptom"],
    record: ["Photos of colour changes (keep them on your phone)", "What triggered each episode and how long it lasted"],
    tests: ["Blood tests to check for an underlying condition"],
    ask: ["Could this be linked to another condition?"],
    nhs: [nhs("conditions/raynauds/", "Raynaud's")],
  },

  // ---------- Joints & immune system ----------
  {
    slug: "eds",
    name: "Ehlers-Danlos syndromes (EDS)",
    aka: ["EDS", "hEDS"],
    category: "Joints & immune system",
    summary:
      "A group of inherited conditions that affect connective tissue. Hypermobile EDS is the most common type and can cause very flexible joints that dislocate easily, joint pain, fragile skin that bruises easily, and fatigue.",
    symptoms: ["joint-dislocation", "joint-pain", "easy-bruising", "fatigue", "muscle-pain", "fast-heart-standing", "dizziness"],
    trackers: ["pain", "symptom", "standing"],
    record: ["Dislocations or partial dislocations", "Joint pain locations", "Bruising and skin problems", "Family history"],
    tests: ["Diagnosis is based on examination and history for hypermobile EDS", "Genetic testing for some other types"],
    ask: ["Could my joint problems be hypermobility-related?", "Would physiotherapy help?"],
    nhs: [nhs("conditions/ehlers-danlos-syndromes-eds/", "Ehlers-Danlos syndromes")],
    support: [{ label: "Ehlers-Danlos Support UK", url: "https://ehlers-danlos.uk" }],
  },
  {
    slug: "joint-hypermobility",
    name: "Joint hypermobility syndrome",
    aka: ["Hypermobility spectrum disorder"],
    category: "Joints & immune system",
    summary: "Having very flexible joints that cause pain and other symptoms, such as joints that click or dislocate easily, and tiredness.",
    symptoms: ["joint-pain", "joint-dislocation", "muscle-pain", "fatigue"],
    trackers: ["pain", "symptom"],
    record: ["Painful joints and when they hurt", "Dislocations or injuries", "What activity brings it on"],
    tests: ["Examination of joint flexibility"],
    ask: ["Could I be referred to physiotherapy?"],
    nhs: [nhs("conditions/joint-hypermobility-syndrome/", "Joint hypermobility syndrome")],
    support: [{ label: "Hypermobility Syndromes Association", url: "https://www.hypermobility.org" }],
  },
  {
    slug: "lupus",
    name: "Lupus (SLE)",
    aka: ["SLE"],
    category: "Joints & immune system",
    summary:
      "A long-term autoimmune condition where the immune system attacks healthy tissue. Common symptoms are joint pain, skin rashes (often across the cheeks and nose) and extreme tiredness. Symptoms often come in flares.",
    symptoms: ["joint-pain", "rash", "fatigue", "mouth-ulcers", "hair-loss", "fever", "cold-fingers", "chest-pain", "weight-change"],
    trackers: ["symptom", "pain", "energy"],
    record: ["Photos of rashes when they appear", "Joint pain and swelling", "Flares: when they started and what came before (e.g. sun exposure)"],
    tests: ["Blood tests, including antibody tests", "Urine tests"],
    ask: ["Can I have blood tests for autoimmune conditions?", "Could I be referred to a rheumatologist?"],
    nhs: [nhs("conditions/lupus/", "Lupus")],
    support: [{ label: "LUPUS UK", url: "https://lupusuk.org.uk" }],
  },
  {
    slug: "rheumatoid-arthritis",
    name: "Rheumatoid arthritis",
    category: "Joints & immune system",
    summary:
      "An autoimmune condition where the immune system attacks the joints, causing pain, swelling and stiffness, usually in the hands, feet and wrists. Stiffness is often worse in the morning. Early treatment matters.",
    symptoms: ["joint-pain", "joint-swelling", "morning-stiffness", "fatigue"],
    trackers: ["pain", "symptom"],
    record: ["Which joints are swollen or painful, and whether both sides are affected", "How long morning stiffness lasts", "Tiredness and feeling generally unwell"],
    tests: ["Blood tests for inflammation and antibodies", "X-rays or ultrasound of joints"],
    ask: ["Could this be inflammatory arthritis?", "Can I be referred to a rheumatologist?"],
    nhs: [nhs("conditions/rheumatoid-arthritis/", "Rheumatoid arthritis")],
    nice: [nice("ng100", "Rheumatoid arthritis")],
    support: [{ label: "National Rheumatoid Arthritis Society", url: "https://nras.org.uk" }, { label: "Arthritis UK", url: "https://www.arthritis-uk.org" }],
  },
  {
    slug: "ankylosing-spondylitis",
    name: "Ankylosing spondylitis (axial spondyloarthritis)",
    aka: ["AS", "axSpA"],
    category: "Joints & immune system",
    summary:
      "A long-term condition where the spine and other joints become inflamed. Back pain and stiffness typically improve with movement and get worse with rest.",
    symptoms: ["back-pain", "morning-stiffness", "fatigue", "joint-pain"],
    trackers: ["pain", "symptom"],
    record: ["Back pain that wakes you in the night", "How long morning stiffness lasts", "Whether exercise helps and rest makes it worse"],
    tests: ["Blood tests", "MRI or X-ray"],
    ask: ["Could my back pain be inflammatory?", "Can I be referred to a rheumatologist?"],
    nhs: [nhs("conditions/ankylosing-spondylitis/", "Ankylosing spondylitis")],
    nice: [nice("ng65", "Spondyloarthritis")],
    support: [{ label: "National Axial Spondyloarthritis Society", url: "https://nass.co.uk" }],
  },
  {
    slug: "psoriatic-arthritis",
    name: "Psoriatic arthritis",
    category: "Joints & immune system",
    summary: "A type of arthritis that can affect people with the skin condition psoriasis, causing painful, swollen and stiff joints.",
    symptoms: ["joint-pain", "joint-swelling", "morning-stiffness", "rash", "fatigue"],
    trackers: ["pain", "symptom"],
    record: ["Joint pain and swelling", "Skin and nail changes", "Morning stiffness"],
    tests: ["Blood tests", "X-rays or scans"],
    ask: ["Could my joint pain be linked to my psoriasis?"],
    nhs: [nhs("conditions/psoriatic-arthritis/", "Psoriatic arthritis")],
    support: [{ label: "Psoriasis UK", url: "https://psoriasisuk.org.uk" }],
  },
  {
    slug: "sjogrens",
    name: "Sjögren's syndrome",
    category: "Joints & immune system",
    summary: "A condition where the immune system affects the glands that make tears and saliva, causing dry eyes and a dry mouth. It can also cause tiredness and joint pain.",
    symptoms: ["dry-eyes-mouth", "fatigue", "joint-pain", "muscle-pain", "rash"],
    trackers: ["symptom", "energy"],
    record: ["Dryness of eyes, mouth, skin", "Tiredness and joint pain"],
    tests: ["Blood tests", "Eye tests measuring tear production"],
    ask: ["Could dry eyes and mouth be linked to my other symptoms?"],
    nhs: [nhs("conditions/sjogrens-syndrome/", "Sjögren's syndrome")],
    support: [{ label: "Sjögren's UK", url: "https://sjogrensuk.org" }],
  },

  // ---------- Blood & thyroid ----------
  {
    slug: "underactive-thyroid",
    name: "Underactive thyroid (hypothyroidism)",
    category: "Blood & thyroid",
    summary: "The thyroid gland doesn't make enough hormones. Symptoms develop slowly and include tiredness, weight gain, feeling cold, low mood, constipation and aches.",
    symptoms: ["fatigue", "weight-change", "feeling-cold", "low-mood", "constipation", "muscle-pain", "hair-loss", "heavy-periods", "brain-fog"],
    trackers: ["symptom", "energy"],
    record: ["Tiredness and how it affects your day", "Weight, temperature sensitivity and mood"],
    tests: ["A thyroid function blood test"],
    ask: ["Can my thyroid be checked?"],
    nhs: [nhs("conditions/underactive-thyroid-hypothyroidism/", "Underactive thyroid")],
    nice: [nice("ng145", "Thyroid disease")],
    support: [{ label: "British Thyroid Foundation", url: "https://www.btf-thyroid.org" }],
  },
  {
    slug: "overactive-thyroid",
    name: "Overactive thyroid (hyperthyroidism)",
    category: "Blood & thyroid",
    summary: "The thyroid gland makes too much hormone. Symptoms can include anxiety, irritability, a fast or irregular heartbeat, weight loss, trouble sleeping and muscle weakness.",
    symptoms: ["anxiety", "irritability", "palpitations", "weight-change", "insomnia", "muscle-weakness", "diarrhoea", "irregular-periods"],
    trackers: ["symptom", "sleep", "mood"],
    record: ["Palpitations and when they happen", "Weight change", "Sleep and anxiety"],
    tests: ["A thyroid function blood test"],
    ask: ["Can my thyroid be checked?"],
    nhs: [nhs("conditions/overactive-thyroid-hyperthyroidism/", "Overactive thyroid")],
    nice: [nice("ng145", "Thyroid disease")],
    support: [{ label: "British Thyroid Foundation", url: "https://www.btf-thyroid.org" }],
  },
  {
    slug: "iron-deficiency-anaemia",
    name: "Iron deficiency anaemia",
    category: "Blood & thyroid",
    summary: "Not having enough iron, so the body makes fewer healthy red blood cells. It can cause tiredness, breathlessness, palpitations and pale skin. Heavy periods and gut conditions are common causes.",
    symptoms: ["fatigue", "breathlessness", "palpitations", "pale-skin", "headache", "hair-loss", "heavy-periods"],
    trackers: ["symptom", "period", "energy"],
    record: ["Tiredness and breathlessness", "How heavy your periods are", "Any gut symptoms or blood in poo"],
    tests: ["A full blood count and iron (ferritin) blood test"],
    ask: ["Can I have a blood test for anaemia?", "What's causing the low iron?"],
    nhs: [nhs("conditions/iron-deficiency-anaemia/", "Iron deficiency anaemia")],
  },
  {
    slug: "b12-deficiency",
    name: "Vitamin B12 or folate deficiency anaemia",
    aka: ["Pernicious anaemia"],
    category: "Blood & thyroid",
    summary: "Low levels of vitamin B12 or folate. Symptoms include tiredness, pins and needles, a sore tongue or mouth ulcers, problems with memory and concentration, and changes to vision or balance.",
    symptoms: ["fatigue", "numbness-tingling", "mouth-ulcers", "brain-fog", "vision-problems", "balance-problems", "low-mood", "pale-skin"],
    trackers: ["symptom", "energy"],
    record: ["Pins and needles and where you feel them", "Memory and concentration problems", "Your diet (e.g. vegan) and any gut conditions"],
    tests: ["Blood tests for B12 and folate levels"],
    ask: ["Can my B12 and folate be checked?"],
    nhs: [nhs("conditions/vitamin-b12-or-folate-deficiency-anaemia/", "Vitamin B12 or folate deficiency anaemia")],
    support: [{ label: "Pernicious Anaemia Society", url: "https://pernicious-anaemia-society.org" }],
  },

  // ---------- Bladder ----------
  {
    slug: "bladder-pain-syndrome",
    name: "Bladder pain syndrome (interstitial cystitis)",
    aka: ["Interstitial cystitis", "IC"],
    category: "Bladder",
    summary: "A long-term condition that causes pelvic pain and problems peeing, such as needing to go often and urgently. Tests often show no infection.",
    symptoms: ["bladder-pain", "frequent-urination", "bladder-urgency", "pelvic-pain", "pain-during-sex"],
    trackers: ["bladder", "drink", "pain", "food"],
    record: ["A 3-day bladder diary: drinks, toilet trips, volumes and urgency", "Pain levels and whether peeing relieves them", "Foods and drinks that seem to make it worse"],
    tests: ["Urine tests to rule out infection", "Cystoscopy (a camera into the bladder)"],
    ask: ["My urine tests keep coming back clear. What else could it be?", "Can I be referred to a urologist?"],
    nhs: [nhs("conditions/bladder-pain-syndrome/", "Bladder pain syndrome")],
    support: [{ label: "Bladder Health UK", url: "https://bladderhealthuk.org" }],
  },
  {
    slug: "urinary-incontinence",
    name: "Urinary incontinence",
    category: "Bladder",
    summary: "Unintentionally passing urine. It's common, and the main types are stress incontinence (leaks when coughing, sneezing or exercising) and urge incontinence (a sudden, strong need to go).",
    symptoms: ["leaking", "bladder-urgency", "frequent-urination"],
    trackers: ["bladder", "drink"],
    record: ["A bladder diary for at least 3 days: drinks, wees, urgency and leaks", "What you were doing when you leaked"],
    tests: ["A bladder diary", "Urine test", "Pelvic examination"],
    ask: ["Could I be referred to a pelvic health physiotherapist?"],
    nhs: [nhs("conditions/urinary-incontinence/", "Urinary incontinence")],
    nice: [nice("ng123", "Urinary incontinence and pelvic organ prolapse in women")],
    support: [{ label: "Bladder & Bowel Community", url: "https://www.bladderandbowel.org" }],
  },
];

export const CATEGORIES: Category[] = [
  "Gut & digestion",
  "Periods, hormones & pelvic health",
  "Pain & fatigue",
  "Joints & immune system",
  "Heart & circulation",
  "Brain & nerves",
  "Blood & thyroid",
  "Bladder",
];

export function getCondition(slug: string) {
  return CONDITIONS.find((c) => c.slug === slug);
}

export function conditionsForSymptom(id: string) {
  return CONDITIONS.filter((c) => c.symptoms.includes(id));
}
