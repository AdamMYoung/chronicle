/**
 * Practical guides, written in our own words with links to NHS, NICE and
 * government sources. Keep claims tied to a linked source.
 */
import type { Link } from "./conditions";

export interface GuideSection {
  heading: string;
  body?: string[];
  bullets?: string[];
}

export interface Guide {
  slug: string;
  title: string;
  description: string;
  sections: GuideSection[];
  sources: (Link & { source: "NHS" | "NICE" | "GOV.UK" | "Charity" })[];
}

export const GUIDES: Guide[] = [
  {
    slug: "which-diary",
    title: "Which diary do I need?",
    description: "What each diary is for, how long doctors usually ask you to keep it, and what they're looking for.",
    sections: [], // generated from the tracker definitions on the page itself
    sources: [
      { label: "NICE CG150: Headaches – headache diaries", url: "https://www.nice.org.uk/guidance/cg150", source: "NICE" },
      { label: "NICE QS77: Bladder diaries", url: "https://www.nice.org.uk/guidance/qs77", source: "NICE" },
      { label: "NICE CG61: IBS in adults", url: "https://www.nice.org.uk/guidance/cg61", source: "NICE" },
      { label: "NHS: diet and lifestyle for IBS", url: "https://www.nhs.uk/conditions/irritable-bowel-syndrome-ibs/diet-lifestyle-and-medicines/", source: "NHS" },
    ],
  },
  {
    slug: "preparing",
    title: "Getting the most from a GP appointment",
    description: "A short checklist for before, during and after, so a 10-minute appointment covers what matters most.",
    sections: [
      {
        heading: "Before you go",
        bullets: [
          "Write down your top three concerns, most important first. Appointments are short, so lead with the one that matters most.",
          "Make a simple timeline: when it started, how it has changed, and anything that seemed to set it off.",
          "Describe the impact in real terms: days off work, things you've stopped doing, nights of broken sleep. Your Chronicle report counts these for you.",
          "List every medicine and supplement you take or have tried, including over-the-counter ones, and whether they helped.",
          "Print or save your GP report (or have it open on your phone). Point to the summary page first. The full diary is there if they want it.",
          "If you can, take someone with you. A second pair of ears helps when you're tired or in pain.",
        ],
      },
      {
        heading: "In the appointment",
        bullets: [
          "Start with your most important concern and how long it has been going on.",
          "Show the summary and point to the key numbers (e.g. 'headaches on 14 days a month', 'unable to work 6 days this month').",
          "Ask what they think is going on, and what else it could be.",
          "Ask what the plan is, and repeat it back so you're both clear.",
          "Ask what should make you come back sooner, and who to contact if things get worse.",
          "Ask how and when you'll get any test results. Don't assume no news is good news.",
        ],
      },
      {
        heading: "Afterwards",
        bullets: [
          "Log the appointment in Chronicle straight away while it's fresh: who you saw, what was said, tests ordered and any follow-up date.",
          "If you use the NHS App, check your test results and what was recorded in your notes.",
          "Chase results or referrals if you haven't heard by the date you were given.",
        ],
      },
    ],
    sources: [
      { label: "NHS: GP appointments and bookings", url: "https://www.nhs.uk/nhs-services/gps/gp-appointments-and-bookings/", source: "NHS" },
      { label: "NHS App", url: "https://www.nhs.uk/nhs-app/", source: "NHS" },
      { label: "NHS: access your NHS account and records", url: "https://www.nhs.uk/nhs-app/account/", source: "NHS" },
    ],
  },
  {
    slug: "being-heard",
    title: "If you feel you're not being listened to",
    description: "Being asked for 'just one more diary' again and again is exhausting. Here are practical, polite ways to move things forward.",
    sections: [
      {
        heading: "You're not alone",
        body: [
          "When the government asked women in England about their healthcare, 84% said there had been times they weren't listened to by healthcare professionals. Endometriosis UK found that diagnosis now takes over 9 years on average in the UK. Feeling fobbed off is common, and it isn't your fault.",
        ],
      },
      {
        heading: "Why diaries matter",
        body: [
          "Doctors ask for diaries because many long-term conditions have no single test. Patterns over time are how they get spotted. Chronicle's report puts the key numbers on one page: how often, how bad, and how much it affects your life.",
        ],
      },
      {
        heading: "Questions that move things on",
        bullets: [
          "\"What else could this be, and how would we rule it out?\"",
          "\"If these tests come back normal, what's the next step?\"",
          "\"What would need to happen for you to refer me?\"",
          "\"Could you note in my records that we discussed this and why a test or referral isn't being done?\"",
          "\"When should I come back if things don't improve?\"",
        ],
      },
      {
        heading: "Your options",
        bullets: [
          "Ask for a longer or double appointment if you have several connected problems.",
          "Ask to see a different GP at your practice, for example one with a special interest in your type of symptoms. You can also ask for a second opinion; it isn't automatic, but it's a reasonable request.",
          "In England, the NHS says that in many cases you have a legal right to choose where you have your NHS treatment. This is worth knowing when you're referred.",
          "Read your GP record and test results in the NHS App so you can check what has been recorded.",
          "For problems with hospital care, the Patient Advice and Liaison Service (PALS) can help informally. If that doesn't resolve it, you can make a formal complaint.",
          "Charities for specific conditions often have guides and helplines for exactly this situation. You'll find links on the condition pages.",
        ],
      },
    ],
    sources: [
      {
        label: "GOV.UK: Women's Health – Let's talk about it survey results",
        url: "https://www.gov.uk/government/calls-for-evidence/womens-health-strategy-call-for-evidence/outcome/results-of-the-womens-health-lets-talk-about-it-survey",
        source: "GOV.UK",
      },
      { label: "Endometriosis UK: diagnosis times report", url: "https://www.endometriosis-uk.org/news/endometriosis-uk-release-new-report-highlighting-alarming-increase-endometriosis-diagnosis", source: "Charity" },
      { label: "NHS: your choices in the NHS", url: "https://www.nhs.uk/using-the-nhs/about-the-nhs/your-choices-in-the-nhs/", source: "NHS" },
      { label: "NHS: what is PALS?", url: "https://www.nhs.uk/nhs-services/hospitals/what-is-pals-patient-advice-and-liaison-service/", source: "NHS" },
      { label: "NHS England: feedback and complaints about NHS services", url: "https://www.england.nhs.uk/contact-us/feedback-and-complaints/complaint/", source: "NHS" },
      { label: "NHS: access your NHS account and records", url: "https://www.nhs.uk/nhs-app/account/", source: "NHS" },
    ],
  },
  {
    slug: "before-tests",
    title: "Getting ready for common tests",
    description: "Some tests only work if you prepare for them. These are the ones people most often get caught out by.",
    sections: [
      {
        heading: "Coeliac disease blood test: keep eating gluten",
        body: [
          "The test looks for antibodies your body only makes while you're eating gluten. NICE advises eating some gluten in more than one meal every day for at least 6 weeks before the test. If you've already cut gluten out, tell your GP before the test. Don't just stop and start on your own.",
        ],
      },
      {
        heading: "Headache diary: at least 8 weeks",
        body: [
          "NICE recommends recording headaches for a minimum of 8 weeks, including every medicine taken (prescribed and over-the-counter), possible triggers and the link to your period. For period-related migraine, at least 2 menstrual cycles.",
        ],
      },
      {
        heading: "Bladder diary: at least 3 days",
        body: [
          "For urinary incontinence, NICE expects a bladder diary of at least 3 days, recording drinks, each time you pass urine, urgency and any leaks. Include a mix of work and home days if you can.",
        ],
      },
      {
        heading: "Lying and standing heart rate",
        body: [
          "If PoTS is suspected, your GP may check your heart rate and blood pressure lying down and after standing up. Home readings are a useful extra, but only do them if it feels safe, with someone nearby.",
        ],
      },
      {
        heading: "Blood tests",
        body: ["Some blood tests need you to fast or to be taken at a certain time of day. Ask when the test is booked, and check the NHS page on blood tests."],
      },
    ],
    sources: [
      { label: "NICE NG20: Coeliac disease", url: "https://www.nice.org.uk/guidance/ng20", source: "NICE" },
      { label: "NHS: diagnosing coeliac disease", url: "https://www.nhs.uk/conditions/coeliac-disease/diagnosis/", source: "NHS" },
      { label: "NICE CG150: Headaches", url: "https://www.nice.org.uk/guidance/cg150", source: "NICE" },
      { label: "NICE QS77: Urinary incontinence in women", url: "https://www.nice.org.uk/guidance/qs77", source: "NICE" },
      { label: "NHS: PoTS", url: "https://www.nhs.uk/conditions/postural-tachycardia-syndrome/", source: "NHS" },
      { label: "NHS: blood tests", url: "https://www.nhs.uk/tests-and-treatments/blood-tests/", source: "NHS" },
    ],
  },
  {
    slug: "urgent-help",
    title: "When to get urgent help",
    description: "Living with ongoing symptoms can make it hard to tell when something is new or serious. If in doubt, get help.",
    sections: [
      {
        heading: "Call 999 in an emergency",
        body: ["For example, sudden chest pain, difficulty breathing, signs of a stroke, a seizure, or someone who has collapsed or can't be woken. The NHS page lists more."],
      },
      {
        heading: "Use NHS 111 when you need help fast but it isn't an emergency",
        body: ["111 online or by phone can tell you where to go and what to do, including out of hours. Tell them about your long-term conditions."],
      },
      {
        heading: "See your GP soon if something has changed",
        bullets: [
          "A new symptom, or a familiar one that is clearly different or much worse",
          "Blood in your poo or pee, or bleeding from the bottom",
          "Losing weight without trying",
          "A symptom you've been told to watch for",
        ],
      },
      {
        heading: "If you're struggling emotionally",
        body: [
          "Long-term illness is hard. If you're in crisis, call 111 or contact your GP, or talk to Samaritans any time on 116 123. If you or someone else is in immediate danger, call 999.",
        ],
      },
    ],
    sources: [
      { label: "NHS: when to call 999", url: "https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-call-999/", source: "NHS" },
      { label: "NHS: when to use 111", url: "https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-use-111/", source: "NHS" },
      { label: "NHS 111 online", url: "https://111.nhs.uk/", source: "NHS" },
      { label: "NHS: bleeding from the bottom", url: "https://www.nhs.uk/symptoms/bleeding-from-the-bottom-rectal-bleeding/", source: "NHS" },
    ],
  },
];

export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug);
