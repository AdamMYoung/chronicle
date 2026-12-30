# Chronicle

**A free, private symptom diary for people living with chronic illness.**

GPs often ask people to keep diaries before they'll investigate further: food diaries, stool diaries, headache diaries, bladder diaries, period diaries. Chronicle keeps them all in one place, shows patterns, and turns them into a one-page report to take to an appointment. It also has plain-English pages on conditions that are often slow to diagnose, each linked to the NHS page it's based on.

- **No sign-up.** Open it and start logging.
- **Your data stays with you.** Everything is stored in your browser. Chronicle has no server or database.
- **Back up to storage you already have.** Google Drive (a hidden app folder in your own Drive), or a backup file saved to iCloud Drive, Files, OneDrive or anywhere else. You can add a passphrase so backups are encrypted on your device first.
- **Works on phones and computers.** It can be added to your home screen, and every page works offline after the first visit.

> Chronicle is a diary and information tool. It doesn't diagnose and isn't a medical device. It is an independent project and isn't part of, or endorsed by, the NHS or NICE.

| Today | Insights |
| --- | --- |
| ![Today page](docs/screenshots/today-desktop.png) | ![Insights page](docs/screenshots/insights-desktop.png) |

| Pain body map | Headache head map | GP report |
| --- | --- | --- |
| ![Body map](docs/screenshots/pain-map-mobile.png) | ![Head map](docs/screenshots/head-map-mobile.png) | ![GP report](docs/screenshots/report-mobile.png) |

---

## Contents

- [Features](#features)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Configuration](#configuration)
- [Setting up Google Drive sync](#setting-up-google-drive-sync)
- [Deploying](#deploying)
- [How it works](#how-it-works)
- [How the code is organised](#how-the-code-is-organised)
- [Adding a diary or condition](#adding-a-diary-or-condition)
- [Medical content and safety](#medical-content-and-safety)
- [Licence](#licence)

## Features

**18 diaries**, each with a short note on why doctors ask for it and how long to keep it.

| Diary | What it records | Based on |
| --- | --- | --- |
| Symptoms | What, how bad (0–10), how long, triggers, impact on your day | |
| Food & drink | Meals, common triggers (gluten, dairy, caffeine…), how you felt after | NHS IBS advice, NICE CG61 |
| Drinks | Water, coffee, tea and other drinks, with one-tap buttons and daily totals. Log a total for the whole day with "All day" | NICE CG61, NHS PoTS |
| Bowel | Bristol Stool Scale type, urgency, blood, mucus, pain | NICE CG61 |
| Headache | Head map, severity, duration, other symptoms, painkillers, triggers, period link | NICE CG150 |
| Pain | Body map, severity, type of pain, swelling, what helped | NICE NG193 |
| Energy & activity | Energy, activity level, crashes after effort, brain fog | NICE NG206 |
| Night sleep | Hours, quality, and (under "More details") times, wakings and waking up refreshed | NHS insomnia |
| Naps | One entry per nap with its length, so the number of naps and the minutes add up on their own. Older sleep entries that had a naps total were moved here automatically | NHS insomnia |
| Period & cycle | Flow, product changes, clots, pain, other symptoms | NHS heavy periods, NICE NG73 |
| Bladder | Drinks, wees, volumes, urgency, leaks | NICE QS77 |
| Medicines | Name, dose, whether it helped, side effects | |
| Lying & standing heart rate | Readings lying down and 1–10 minutes after standing | NHS PoTS |
| Mood & stress | Mood, stress, anxiety | |
| End-of-day recap | A few taps to rate the whole day: overall, energy, mood, last night's sleep and pain. Offered on Today from 5pm | |
| Appointments & tests | Who you saw, what was decided, tests, follow-up date | |
| Daily life | Work, plans and other things missed, and help needed. The report turns it into plain sentences | |
| Test results | The number, its unit and the lab's own range, copied from a letter or the NHS App | |

**A short start.** Three steps ask what someone wants help with, suggest a few diaries (any others, and symptoms of their own, can be added), and offer a diary plan and a reminder. It can be skipped, and run again from Settings.

**Today keeps to what matters now.** One prompt at a time (an appointment tomorrow, "What did they say?", last night's sleep, a recap from 5pm, missed days, a backup), any running timer, any diary plan, and the six diaries used most at this time of day. The rest are behind "All diaries". Which prompt comes first is decided in `src/features/today/choose.ts`.

**Quicker logging**

- **Same as yesterday**: yesterday's entries as a list. Untick what was different and add the rest
- **Usuals**: a name for things you have together ("Morning tablets"), logged with one tap
- **Timers**: start one when a headache or nap begins. "It's over" opens the form with the length filled in
- **Catch up**: rate each missed day with one tap, or say you don't remember. Anything logged on a later day is marked "added later", in the report too

**Short forms.** Every form asks for the one or two things that matter, with the rest under "More details (optional)". The time defaults to now (tap "Change time" to set it), and notes are one tap away. Fields you've filled in before open automatically when you edit an entry.

**Quick logging.** Water, coffee and tea are one tap on the Today page, with today's total. Medicines and other drinks you've logged before can be logged again in one tap too, with an Undo. Other diaries offer "start from a recent entry" to fill in the form with what you usually log (meals, headache pattern, sleep times), and every form has time shortcuts (now, 30 minutes ago, yesterday).

**Say or type what to log.** The *Say or type what to log* page (linked from Today and Log) takes everything in one go, in any order: "slept 5 hours woke up with a headache about a 6 took two paracetamol had a coffee and some toast". It then opens as a series of pop-ups, one thing at a time:

1. **What was found.** A list of the entries, so anything wrong can be taken out.
2. **Questions.** For each entry, one question per step for anything the form needs that wasn't said ("Which side, left or right?"). Answer with a tap, by typing or by voice.
3. **The form.** The normal diary form, filled in, to check and save. Then on to the next entry.

Closing the pop-ups part way keeps the rest, with a *Carry on* button. Nothing is saved until Save is tapped.

It uses plain rules, **not** an AI model or any remote service: the parsing runs on the device and typed text never leaves it. The rules are word lists plus three small libraries that run in the browser with no network: [chrono-node](https://github.com/wanasit/chrono) reads dates and times, [compromise](https://github.com/spencermountain/compromise) tags words, and [fuse.js](https://www.fusejs.io/) spots mangled medicine and symptom names ("ibuprophen", "coco damol", "migrane"). A guess at a medicine or symptom is never filled in on its own: the entry is made with that field empty and the page asks "Did you mean ibuprofen?". A medicine is joined to what it was taken for: "had a headache and took some paracetamol" puts the paracetamol on the headache, and "Headache" on the medicine. When nobody says how much, the dose is filled in from the last time that medicine was logged, or else from the pack, for the few medicines sold in one ordinary adult strength (paracetamol 2 × 500mg, ibuprofen 2 × 200mg, cetirizine and loratadine 1 × 10mg, from the NHS medicines pages; see `src/features/voice/doses.ts`). The form says when a dose was filled in. Aspirin, co-codamol, Nurofen Plus and prescriptions are left empty, because there is no safe guess. Everyday words ("enrgy", "shoudler", "brekfast") are put right quietly. A number the form itself wouldn't allow is dropped and asked for instead. The parser is loaded with a dynamic import, so only the `/voice` page downloads it.

Speech to text uses the browser's own `SpeechRecognition`, wrapped by `src/features/voice/listen.ts` so that one tap means "listen until I say stop": it retries if the microphone doesn't open (but never while the browser may be asking for permission), carries on after a pause, keeps everything already heard and always ends with a clear message. The pop-up only opens once the microphone has, so waiting never locks the page. Safari needs Dictation or Siri to be on, and reports a refusal with an `error` event and no `end`, so both are handled. Where the browser has no speech to text, the microphone button is hidden and typing still works. Browsers may send the audio to their maker (Google, Apple or Microsoft) to transcribe it. Chronicle asks for on-device recognition where it is ready to use. Otherwise, or if that fails, it asks once before the microphone opens and remembers the yes on the device (`src/features/voice/consent.ts`). Not covered: the lying and standing heart rate diary.

**Touch.** On a phone it works like an app. Every gesture has a button that does the same, and anything that adds or removes an entry can be undone.

| Where | Gesture | Same thing without it |
|---|---|---|
| An entry (Today, History, Calendar) | Swipe left to delete, right to log it again, hold for a menu | The dots on the row |
| Diaries on Today | Hold, then drag to rearrange | Arrows in Settings |
| Drinks, naps and medicines on Today | Hold to say it was earlier | The diary's form |
| Calendar | Swipe to change month, hold a day to log on it | Arrows, and Log beside the day |
| 0 to 10 scales | Slide along the numbers | Tap a number |
| The plus | Tap for every diary, hold to go straight to talking | The first button in the sheet |
| Sheets and the menu | Drag away | Close button, Escape or a tap outside |

The sums are in `src/lib/gestures.ts`. Swipes that start at the very edge of the screen are left to the browser.

**Body map and head map.** Tap where it hurts on a front and back body, or on a face and the back of the head. Left and right are recorded, so one-sided headaches and pain patterns show clearly. Insights and the GP report turn them into heat maps.

**Diary plans.** An 8-week headache diary, a 3-day bladder diary, a 2-cycle period diary, a 4-week food and tummy diary, 6 weeks of eating gluten before a coeliac test, and a 2-week sleep diary. Each says how far you've got, lets you say "No headache today", and ends with a report for exactly those dates. They are data in `src/features/plans/programs.ts`.

**For my doctor**

- **Appointments**: what's next, what you want to ask, and a big, short version to read from in the room, with space for what was said. Follow-up dates are brought up until something is booked
- **GP report**: the first page is always one side of A4: your questions, effect on daily life, main symptoms, one line for each diary, medicines and results. The detailed breakdown and every entry follow it in the same PDF. Either can be left out, and there's a CSV. *Download PDF* makes the file on the device (`src/features/report/pdf.ts`, loaded only when it's tapped), so it doesn't depend on the browser's print dialog
- **My story so far**: a timeline of what the diary knows (first logged symptoms, medicines, appointments, results) and anything you add, even if you only know the year
- **Test results**: each test over time against the lab's range, with no interpretation

**Ways to see your data**

- **History**: a searchable, filterable list of everything, or a month shaded by how bad each day was. The diaries you picked are remembered on this device (never in the address). The search text isn't kept
- **One count for each symptom**: nausea ticked after a meal, with a headache, while standing or in the symptom diary is the same nausea, and counts once a day. Insights, the GP report and the story all use `symptomsIn()` in `src/lib/analysis/symptoms.ts`. Headache days, crashes, pain, energy, mood, drinks and medicines are joined up across diaries in the same way. Only what someone said they had is used
- **Insights**: charts, a simple "what tends to come before a bad day" comparison, and **before and after**: the same number of days either side of a date, such as starting a medicine. It says what changed, never why

**Not losing it.** The browser is asked once, after the first save, to keep the diary when space runs low, and Settings says what it answered. Someone with ten or more entries and no backup is reminded now and then.

**Reminders** are a calendar file made on the device, so nothing is sent anywhere. The wording is neutral ("Check in"), because calendars show on lock screens.

**Information**

- 33 condition pages (IBS, coeliac disease, endometriosis, ME/CFS, PoTS, lupus and more), each linking to its NHS page, NICE guidance and UK charities
- Privacy policy and terms of use pages, written in plain English
- Guides: which diary you need, getting the most from a GP appointment, what to do if you feel you're not being listened to, getting ready for common tests, and when to get urgent help

## Getting started

You need **Node.js 22 or later** and **npm 10 or later**.

```bash
git clone https://github.com/AdamMYoung/chronicle.git
cd chronicle
npm install
npm run dev
```

Open http://localhost:3000. Everything works without any configuration. Google Drive sync is optional (see below).

To try the production build locally:

```bash
npm run build        # writes the static site to ./out
npm run preview      # serves ./out
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server on port 3000 |
| `npm run build` | Build the static site into `out/` |
| `npm run preview` | Serve the built `out/` folder locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run the unit tests (Vitest) |
| `npm run voice:eval` | Print how accurately the voice parser reads every set of cases, per diary, with what came out wrong and why. Set `VOICE_CASES=2000` for more generated ones |
| `npm run voice:snapshot` | Rewrite the committed record of how every case parses (`src/features/voice/__snapshots__/`), after a deliberate parser change |
| `npm run typecheck` | Type-check the project (run `npx next typegen` once first) |
| `npm run check:links` | Check every NHS, NICE and charity link still works |

## Configuration

Copy `.env.example` to `.env.local` and fill in what you need.

| Variable | Required | What it's for |
| --- | --- | --- |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | No | Turns on Google Drive sync. Without it, Settings says Drive sync isn't set up, and file backups still work. |

There are no secrets. The Google client ID is public by design, and there's no server to hold anything else.

## Setting up Google Drive sync

1. In [Google Cloud Console](https://console.cloud.google.com), create a project and enable the **Google Drive API**.
2. Set up the **OAuth consent screen**. Add the scope `https://www.googleapis.com/auth/drive.appdata`. This is a non-sensitive scope, so only basic verification is needed. Use `https://chronicle.adammyoung.com/privacy/` as the privacy policy link and `https://chronicle.adammyoung.com/terms/` as the terms of service link, and add `adammyoung.com` as an authorised domain.
3. Under **Credentials**, create an **OAuth client ID** of type *Web application*. Under *Authorised JavaScript origins*, add `https://chronicle.adammyoung.com` (or your own site's address) and `http://localhost:3000`.
4. Put the client ID in `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (in `.env.local` for development, and in the Vercel project's environment variables for the live site) and rebuild.

With the `drive.appdata` scope, Chronicle can only see the one file it creates in a hidden app folder. It can't see anything else in someone's Drive.

## Deploying

The live site is **https://chronicle.adammyoung.com**, hosted on [Vercel](https://vercel.com).

### How it's hosted

- The Vercel project `chronicle` is linked to this GitHub repository. Every push to `main` deploys to production, and pull requests get preview deployments.
- Vercel runs `npm run build` and serves the static site that Next.js exports to `out/`.
- `chronicle.adammyoung.com` is a custom domain on the project. DNS for `adammyoung.com` is managed in Cloudflare, with a `CNAME` record for `chronicle` pointing at Vercel. The record is **DNS only** (not proxied through Cloudflare), as Vercel recommends, so Vercel can issue and renew the HTTPS certificate.
- `vercel.json` sets security headers: HSTS, a content security policy that only allows Google sign-in as an outside script, no framing and no referrer.
- After the build, `scripts/csp.mjs` (`postbuild`) adds a second policy to each page that lists a hash for every inline script, so no other inline script runs, and `scripts/precache.mjs` lists what to save for offline. Build with `npm run build`, not `next build`, or the site goes out without either.

### Environment variables

Set these in Vercel → Project → Settings → Environment Variables, then redeploy.

| Name | Required? | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Only for Drive sync | Google OAuth client ID |

No secrets are needed.

### Other hosts

`out/` is a plain static site, so Netlify, Cloudflare or GitHub Pages also work (build command `npm run build`, output folder `out`). Serve it over HTTPS: offline support, encryption and Google sign-in all need it. Security headers would need adding in that host's own format. The script hashes are part of the pages, so they come too.

## How it works

- **Static site.** Next.js 16 with `output: "export"`. Every page is pre-built HTML, so it loads quickly and there's no server to run.
- **Storage.** Entries live in the browser's IndexedDB through [Dexie](https://dexie.org). Deleted entries keep a small marker so deletions sync between devices.
- **Backups.** A backup is a JSON snapshot. With a passphrase it's encrypted with AES-256-GCM, using a key made from the passphrase with PBKDF2-SHA256 (600,000 rounds), all through the browser's Web Crypto API.
- **Sync.** Google Drive sync uses Google Identity Services for a short-lived token, then calls the Drive API straight from the browser. Merging keeps the most recently changed version of each entry, so nothing is duplicated. If Drive holds more than one copy, they are merged into one.
- **Imports.** Each entry from a backup or Drive is checked before it is stored (`src/lib/entry-shape.ts`). Ones that can't be read are skipped and counted, and stay in the Drive copy.
- **Addresses.** The day or entry being shown goes after the `#` (`src/lib/url-params.ts`), never in a `?query`, so the host doesn't receive it. Keep new ones the same way.
- **Offline.** After each build, `scripts/precache.mjs` gives the service worker (`public/sw.js`) a list of every page and file. The diary itself is saved on the first visit, and the guides and conditions in the background. With no signal, or one slower than 4 seconds, saved copies are used. It never sees diary data, which isn't sent over the network.
- **Search engines.** Condition and guide pages have their own titles, descriptions, canonical addresses, Open Graph and Twitter tags and JSON-LD (`MedicalWebPage`, `Article`, breadcrumbs). `sitemap.xml` and `robots.txt` are generated at build time. Screens that show your own diary (log, history, insights, report, appointments, story and so on) are marked `noindex`.
- **Data upgrades.** When the stored shape changes, a Dexie version upgrade rewrites existing entries without losing anything (see `src/lib/migrations.ts`). Backups and Drive copies from older versions are upgraded the same way when they're merged.
- **Insights** are simple counts, averages and comparisons, worked out on the device.

Built with [Next.js](https://nextjs.org), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) on [Base UI](https://base-ui.com), [Dexie](https://dexie.org), [Recharts](https://recharts.org), [Lucide](https://lucide.dev) icons and [Sonner](https://sonner.emilkowal.ski).

## How the code is organised

```
src/
  app/          routes only: each page.tsx sets its title and shows a view from a feature
    _shell/     what's around every page: menu, tabs, providers
  features/     one folder for each thing the app does
    today/ diary/ setup/ plans/ appointments/ report/ story/ results/
    usuals/ catch-up/ timer/ reminders/ safety/ insights/ learn/
    settings/ sync/ voice/
  components/   shared pieces of interface that know nothing about a feature
  hooks/        reading and writing the device's data from React
  lib/          the core, with no React in it: storage, diaries as data, analysis
scripts/        what runs after a build, and the link check
```

**Which way things can import.** `lib` ← `hooks` and `components` ← `features` ← `app`. Nothing imports against the arrow, and ESLint fails if it does (`eslint.config.mjs`). Features may use each other.

**Inside a feature**, the thinking is in plain `.ts` files with tests beside them (`plans/progress.ts`, `today/choose.ts`, `catch-up/days.ts`), and the `.tsx` files only show it.

**The core**

| File | What it's for |
| --- | --- |
| `lib/trackers.ts` | Every diary, defined as data |
| `lib/db.ts` | Entries: the IndexedDB tables, saving, deleting, restoring |
| `lib/records.ts` | Other things people make: plans, usuals, milestones |
| `lib/settings.ts` | Every setting, its default, and whether it goes into backups |
| `lib/changes.ts` | "The diary changed", for whoever needs to know (sync, storage) |
| `lib/analysis/` | Counts, averages and comparisons, one file per subject |
| `lib/migrations.ts` | Upgrades for older stored entries |

**Adding a feature**

1. Make `src/features/<name>/` with its logic in a `.ts` file and a test.
2. To store something new, add a kind to `RecordData` in `lib/records.ts`, or a line to `SETTINGS` in `lib/settings.ts`. Backups, sync and "Delete all data" include it with no further work.
3. Read it with `useRecords("kind")` or `useSetting("name")`. Shared pieces to build with: `PromptCard`, `Disclosure`, `CheckRow`, `LinkRow`, `ViewTabs`, `BottomSheet`.
4. Add the route in `src/app/`, with `...PRIVATE_PAGE` if it shows someone's own data, and a line in `app/_shell/nav.ts` if it belongs in the menu.
5. To have it speak up on Today, add a kind to `Prompt` in `today/choose.ts` and how it looks in `today/prompts.tsx`.

## Adding a diary or condition

**A new diary:** add an entry to `TRACKERS` in `src/lib/trackers.ts`. Fields are defined as data (`scale`, `single`, `multi`, `number`, `time`, `text`, `bodymap`, `headmap` and so on), and the form, history, calendar, report and CSV pick it up automatically. Include a `why` explaining what doctors use it for, and link the source.

**A new condition:** add an entry to `CONDITIONS` in `src/features/learn/conditions.ts`. Every condition needs at least one NHS link. Write the summary in your own words, keep it short and plain, and only include facts the linked pages support. Then run `npm run check:links`.

**Fields can be optional detail.** Add `more: true` to a field to put it under "More details". A diary can also set `allDay` (`"optional"` adds an All day switch, `"always"` means the entry is for a day, not a time), and `timer` to offer a start/stop timer that fills in a length.

**Teaching the voice logger a word:** add it to `src/features/voice/lexicon.ts`. Medicines, drinks, foods and symptoms are plain word lists there (plurals are made for you); compromise tags them and fuse.js uses the same lists for mangled spellings. A diary whose words are regular expressions (body parts, sleep, pain, mood) still has them in its extractor in `parse.ts`.

**Adding a voice example (a "case"):** add a line to `src/features/voice/cases.ts`: `{ say: "took ibuprofen at 8am", expect: [e("medication", { name: "Ibuprofen" }, { at: "08:00" })] }`. `values` only needs the fields the case is about, `missing` lists what the form will still ask for, `suggest` says a "Did you mean ...?" is expected, and `expect: []` means nothing should be logged. Then:

1. `npm run voice:eval` prints the scores (`cases.ts` and the brain dumps must stay at 100%, with every case checked by `npm test`), with every miss and why.
2. `npm run voice:snapshot` rewrites the files in `src/features/voice/__snapshots__/`. Look at the git diff: it shows exactly which utterances now parse differently. The snapshot test fails on any unrecorded change, so this step is deliberate.

**The sets of cases:**

| File | What it is | Tuned against? |
| --- | --- | --- |
| `cases.ts` | Short, one or two things at a time | Yes |
| `cases.braindump.ts`, `2`, `3` | Brain dumps: several diaries at once, run-ons, typos, text speak, dialect, second-language English, changes of mind, and ordinary talk that must log nothing | Yes |
| `cases.answers.ts` | Answers to the follow-up questions | Yes |
| `generate.ts` | Any number of made-up brain dumps: phrases joined at random, then roughed up. The same seed gives the same cases | `TUNED_PIECES` only |
| `cases.holdout.ts`, `cases.braindump.holdout.ts`, `HELD_OUT_PIECES` | Wording written without looking at the parser, to say how it copes with what nobody tuned it to | **No** |

Never change the parser to make a held-out case pass. If one keeps failing, copy it into a tuned file, fix the parser there, and note it in the commit. Correct a held-out case only when its expectation is genuinely wrong. Their floors in `eval.test.ts` are lower on purpose, and their snapshot never fails a run.

The report also counts **a wrong value filled in without asking**, which matters more than a miss: a missed entry can be added, a wrong one may go unnoticed. Cases only check the values they list, so when changing the parser read the snapshot diff for values nobody mentioned. Where the parser is only *asking* ("Did you mean ibuprofen?"), the case counts as right and is shown under "asked first".

**Ids are stored in people's data.** Don't rename a diary, field, option, symptom or body-map region id once it has been released.

## Medical content and safety

- Condition and guide text is written in our own words. It summarises and links to the NHS website and NICE guidance rather than copying them.
- The app points people to information and services. It never scores, ranks or estimates how likely a condition is. Under [MHRA guidance](https://www.gov.uk/government/publications/medical-devices-software-applications-apps), software that only records patient data, like a diary, isn't usually a medical device. Symptom checkers that suggest a diagnosis are. Don't add scoring or diagnosis without a regulatory review.
- Safety prompts (for example blood in poo, or chest pain) link to the relevant NHS page and to NHS 111 and 999.
- Links are checked every week by CI.

## Licence

### Code and written content

Chronicle's source code and its original written content (condition summaries, guides and in-app text) are released under the [MIT Licence](./LICENSE). You can use, change and share them, including commercially, as long as the copyright notice and licence are kept.

If you publish a version of Chronicle, please keep the links to the NHS and NICE sources and the medical disclaimers, and make it clear your version isn't the original project.

### NHS, NICE and other sources

- Chronicle links to the [NHS website](https://www.nhs.uk) and [NICE](https://www.nice.org.uk). It doesn't copy their content. NHS website content is © Crown copyright and NICE content is © NICE. Neither is covered by this repository's licence.
- "NHS" is a registered trade mark. Chronicle doesn't use the NHS logo or identity and isn't affiliated with or endorsed by the NHS or NICE.
- Charity names and links are included for signposting only.
- The Bristol Stool Scale descriptions are short paraphrases of a widely used clinical scale. The stool, body and head drawings are original to this project.

### Third-party software

Chronicle is built on open-source packages, each under its own licence:

| Package | Licence |
| --- | --- |
| Next.js, React, React DOM | MIT |
| Tailwind CSS, tw-animate-css | MIT |
| shadcn/ui, Base UI | MIT |
| Recharts, Sonner, next-themes | MIT |
| Dexie, dexie-react-hooks | Apache 2.0 |
| class-variance-authority | Apache 2.0 |
| Lucide icons (`lucide-react`) | ISC |
| Geist and Geist Mono fonts | SIL Open Font Licence 1.1 |

The full licence texts are included in each package under `node_modules` after installing.

## Contributing

Issues and pull requests are welcome, especially from people with lived experience of chronic illness and from clinicians willing to review content. See [ROADMAP.md](./ROADMAP.md) for what's planned.
