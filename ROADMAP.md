# Roadmap

This plan comes from research into what UK doctors ask people with chronic illness to record, where people get stuck, and what the NHS, NICE and the MHRA say. The rules we're keeping to:

1. **No sign-up, and no health data on our servers.** We don't have any servers. Anything that would need one gets designed around the user's own storage instead.
2. **Signpost, don't diagnose.** Help people collect good evidence and ask good questions. Never score or rank conditions.
3. **Built for bad days.** Every feature should work for someone exhausted, in pain or foggy.

## What the research showed

- **Diaries are the standard first step, and each has a set format.** NICE asks for a headache diary of at least 8 weeks (frequency, duration, severity, other symptoms, every medicine taken, triggers and the link to periods). Bladder diaries last at least 3 days. IBS work-ups use the Bristol Stool Scale and a food and symptom diary. Period-related migraine needs at least 2 cycles. People are often given paper versions with no guidance.
- **People wait a long time to be believed.** 84% of women in the government's Women's Health survey said there had been times they weren't listened to. Endometriosis UK found the average UK diagnosis now takes over 9 years. Showing the impact on daily life (days off work, cancelled plans) is what tends to move things on.
- **Preparation mistakes can ruin tests.** For example, cutting out gluten before a coeliac blood test (NICE says eat gluten in more than one meal a day for 6 weeks first). Painkiller days need tracking because of medication overuse headache.
- **Regulation.** MHRA guidance says patient diaries generally aren't medical devices, but symptom checkers that suggest a diagnosis are. Staying a diary plus signposting keeps Chronicle simple to run.
- **Privacy.** Health data is special category data under UK GDPR. Keeping it on the device, with optional backups to the user's own cloud, avoids us ever holding it.

## Done (v0.1)

- 16 diaries defined as data, with a short explanation for each and NHS/NICE sources
- Today, history, calendar, insights and a printable GP report (PDF/CSV)
- Pattern comparison ("what comes before a bad day")
- 33 condition pages and 5 guides, every page linked to the NHS
- Local storage, encrypted backup files (iCloud Drive and others), Google Drive sync
- Installable, works offline, dark mode, large touch targets
- Body map for pain and head map for headaches, with heat maps in insights and the GP report
- A simple drinks diary with one-tap water, coffee and tea and daily totals
- Drinks can be logged as a total for the whole day ("All day"), with a count of drinks
- Night sleep and naps are separate diaries (naps: one entry each, so count and length come for free). Old sleep entries with a naps total are migrated
- End-of-day recap: rate the day in a few taps, offered on Today from 5pm and used in Insights and the GP report
- History keeps the selected diaries across reloads and visits (on the device only)
- Shorter forms: optional fields sit under "More details", time defaults to now, notes are one tap away
- SEO: canonical addresses, Open Graph and Twitter tags, JSON-LD on condition and guide pages, sitemap and robots, `noindex` on private screens
- Say or type what to log: rule-based parsing (no AI, on device) with chrono-node for times, compromise for words and negation, and fuse.js for speech-recognition mangling (always asked as "Did you mean ...?", never filled in silently); several diaries from one sentence, pre-filled forms, follow-up questions, browser speech to text with typing as the fallback
- Voice flow as step-by-step pop-ups, a microphone that retries and keeps listening through pauses, and a parser tested on messy brain dumps
- Voice parser checks: a committed per-case snapshot (`npm run voice:snapshot`), a held-out set that is never tuned against, and a "Copy what I said" button when nothing is understood (nothing is sent)
- Touch gestures: swipe, hold and drag on entries, diaries, the calendar and scales, with a button for each and Undo
- One-tap logging for medicines and drinks, "start from a recent entry" on other diaries, and time shortcuts

## Next

### 1. Guided diary programmes
Turn "keep a diary" into a plan with a start, an end and a finish line.
- "8-week headache diary", "3-day bladder diary", "2-cycle period diary", "4-week food & symptom diary"
- Progress bar ("Day 23 of 56"), gentle nudges for missing days, and a report that unlocks when it's done
- "Getting ready for a coeliac test": tracks 6 weeks of eating gluten

### 2. Reminders without a server
- Download a recurring reminder (`.ics`) into the calendar people already use
- In-app "you haven't logged today" banner
- Later: local notifications where browsers support them

### 3. Photos
- Attach photos to entries (rashes, swelling, colour changes in fingers, bruising), kept on the device in IndexedDB and included in encrypted backups
- Lupus, Raynaud's, EDS and skin conditions all depend on things that come and go before an appointment

### 4. More than one person
- Profiles on one device, so a partner or parent can keep a diary for someone else
- A separate passphrase for each profile

### 5. iCloud sync (native)
- CloudKit JS using the user's **private** iCloud database (we can't read it)
- Needs an Apple Developer account and a CloudKit container. The `sync/` code is set up for a second provider.
- Until then, backup files saved to iCloud Drive already work on iPhone, iPad and Mac

### 6. Low-energy mode
- "Bad day / OK day / good day" one-tap logging
- Bigger text, option to hide charts (forms already start short: see "More details")
- Voice notes (recorded and kept on the device, not sent away for transcription)

## Later

- **My story so far**: an automatic timeline from first symptom, through every appointment, test and referral, for seeing a new specialist
- **Test results**: record results people can see in the NHS App (for example ferritin, TSH, calprotectin) and chart them over time, with no interpretation
- **Import from wearables**: Apple Health / Google Fit export files for heart rate and sleep (useful for PoTS and ME/CFS), read on the device
- **Weather overlay** (opt in): barometric pressure and temperature next to headaches and joint pain
- **More conditions** where good UK sources exist (for example PMDD, bile acid malabsorption, hypermobile EDS in more detail)
- **Languages**: Welsh first (NHS Wales), then the most common languages in England
- **Sharing a report** without a server: an encrypted file the user sends, or a link where the key stays in the URL fragment

## Quality and trust

- Accessibility audit to WCAG 2.2 AA, plus testing with screen readers and with people who have brain fog or limited hand use
- Clinical review of every condition page, with a "last reviewed" date on each
- Look at the NHS website content API (under its syndication terms) to keep summaries in step with NHS updates
- Weekly link check in CI (already running) and an issue opened automatically if an NHS link moves
- A short data protection impact assessment, even though we don't process health data
- A content security policy and no third-party scripts except Google sign-in, which only loads when someone connects Drive

## Will not do

- Accounts, analytics on health data, or adverts
- Symptom checker scores, "you probably have X", or AI diagnosis
- Selling or sharing data in any form
