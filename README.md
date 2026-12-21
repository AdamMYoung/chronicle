# Chronicle

**A free, private symptom diary for people living with chronic illness.**

GPs often ask people to keep diaries before they'll investigate further: food diaries, stool diaries, headache diaries, bladder diaries, period diaries. Chronicle keeps them all in one place, shows patterns, and turns them into a one-page report to take to an appointment. It also has plain-English pages on conditions that are often slow to diagnose, each linked to the NHS page it's based on.

- **No sign-up.** Open it and start logging.
- **Your data stays with you.** Everything is stored in your browser. Chronicle has no server or database.
- **Back up to storage you already have.** Google Drive (a hidden app folder in your own Drive), or a backup file saved to iCloud Drive, Files, OneDrive or anywhere else. You can add a passphrase so backups are encrypted on your device first.
- **Works on phones and computers.** It can be added to your home screen and works offline.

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
- [Project structure](#project-structure)
- [Adding a diary or condition](#adding-a-diary-or-condition)
- [Medical content and safety](#medical-content-and-safety)
- [Licence](#licence)

## Features

**16 diaries**, each with a short note on why doctors ask for it and how long to keep it.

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

**Short forms.** Every form asks for the one or two things that matter, with the rest under "More details (optional)". The time defaults to now (tap "Change time" to set it), and notes are one tap away. Fields you've filled in before open automatically when you edit an entry.

**Quick logging.** Water, coffee and tea are one tap on the Today page, with today's totals. Medicines and other drinks you've logged before can be logged again in one tap too, with an Undo. Other diaries offer "start from a recent entry" to fill in the form with what you usually log (meals, headache pattern, sleep times), and every form has time shortcuts (now, 30 minutes ago, yesterday).

**Say or type what to log.** The *Say or type what to log* page (linked from Today and Log) takes a sentence such as "slept 6 hours, napped twice for 20 minutes" or "bad headache on the left side about a 7, took ibuprofen". It works out which diaries are involved (several at once is fine), pre-fills each normal form for you to check and save, and asks short follow-up questions for anything a form needs that wasn't said. It uses plain rules, **not** an AI model or any remote service: the parsing runs on the device and typed text never leaves it. The rules are word lists plus three small libraries that run in the browser with no network: [chrono-node](https://github.com/wanasit/chrono) reads dates and times ("2 hours ago", "yesterday afternoon", "half past 8"), [compromise](https://github.com/spencermountain/compromise) tags words (number words, verb forms, negation, and Chronicle's medicine, drink, food and symptom lists), and [fuse.js](https://www.fusejs.io/) spots speech-recognition mangling ("ibuprophen", "coco damol", "migrane"). A guess from the fuzzy matcher is never filled in on its own: the entry is made with that field empty and the page asks "Did you mean ibuprofen?". The parser is loaded with a dynamic import, so only the `/voice` page downloads it. Speech to text uses the browser's own `SpeechRecognition`; where that doesn't exist the microphone button is hidden and typing still works. Note that some browsers (Chrome, Edge) send the audio to their maker's speech service to transcribe it. Chronicle asks for on-device recognition where offered, and says so on the page and in the privacy policy. Not covered: the lying and standing heart rate diary.

**Body map and head map.** Tap where it hurts on a front and back body, or on a face and the back of the head. Left and right are recorded, so one-sided headaches and pain patterns show clearly. Insights and the GP report turn them into heat maps.

**Ways to see your data**

- **Today**: quick-log buttons, today's entries and the last 7 days
- **History**: searchable, filterable list of everything. The diaries you picked are remembered on this device (never in the address, so they can't end up in a log), so a reload or coming back later shows the same tab. The search text isn't kept. "Delete all data" clears it
- **Calendar**: month view shaded by how bad each day was
- **Insights**: daily charts, most frequent symptoms, pain and headache heat maps, Bristol stool chart, cycle lengths, headache and painkiller days per month, and a simple "what tends to come before a bad day" comparison
- **GP report**: choose a date range, add what you want from the appointment, then print, save as PDF or download a CSV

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
| `npm run voice:eval` | Print how accurately the voice parser reads the main cases and the held-out set, per diary, with every case that came out wrong and why |
| `npm run voice:snapshot` | Rewrite the committed record of how every case parses (`src/lib/voice/__snapshots__/`), after a deliberate parser change |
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

### Environment variables

Set these in Vercel → Project → Settings → Environment Variables, then redeploy.

| Name | Required? | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Only for Drive sync | Google OAuth client ID |

No secrets are needed.

### Other hosts

`out/` is a plain static site, so Netlify, Cloudflare or GitHub Pages also work (build command `npm run build`, output folder `out`). Serve it over HTTPS: offline support, encryption and Google sign-in all need it. Security headers would need adding in that host's own format.

## How it works

- **Static site.** Next.js 16 with `output: "export"`. Every page is pre-built HTML, so it loads quickly and there's no server to run.
- **Storage.** Entries live in the browser's IndexedDB through [Dexie](https://dexie.org). Deleted entries keep a small marker so deletions sync between devices.
- **Backups.** A backup is a JSON snapshot. With a passphrase it's encrypted with AES-256-GCM, using a key made from the passphrase with PBKDF2-SHA256 (600,000 rounds), all through the browser's Web Crypto API.
- **Sync.** Google Drive sync uses Google Identity Services for a short-lived token, then calls the Drive API straight from the browser. Merging keeps the most recently changed version of each entry, so nothing is duplicated.
- **Offline.** A small service worker caches the app's pages and files. It never sees diary data, which isn't sent over the network.
- **Search engines.** Condition and guide pages have their own titles, descriptions, canonical addresses, Open Graph and Twitter tags and JSON-LD (`MedicalWebPage`, `Article`, breadcrumbs). `sitemap.xml` and `robots.txt` are generated at build time. Screens that show your own diary (log, history, calendar, insights, report, settings) are marked `noindex`.
- **Data upgrades.** When the stored shape changes, a Dexie version upgrade rewrites existing entries without losing anything (see `src/lib/migrations.ts`). Backups and Drive copies from older versions are upgraded the same way when they're merged.
- **Insights** are simple counts, averages and comparisons, worked out on the device.

Built with [Next.js](https://nextjs.org), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) on [Base UI](https://base-ui.com), [Dexie](https://dexie.org), [Recharts](https://recharts.org), [Lucide](https://lucide.dev) icons and [Sonner](https://sonner.emilkowal.ski).

## Project structure

```
src/
  app/                 pages: today, log, history, calendar, insights, report,
                       conditions, guides, settings, privacy
  components/          app shell, form fields, body/head map, charts, shadcn/ui
  hooks/               data hooks over IndexedDB
  lib/
    trackers.ts        every diary, defined as data
    body-map.ts        body and head map regions
    symptoms.ts        shared symptom list
    conditions.ts      condition pages and their NHS/NICE links
    guides.ts          guide content and sources
    insights.ts        on-device analysis
    migrations.ts      upgrades for older stored entries (tested)
    history-view.ts    remembers the History filter
    voice/             voice logging: parse.ts (extractors, follow-up questions), times.ts
                       (chrono-node), nlp.ts (compromise setup), fuzzy.ts (fuse.js), numbers.ts,
                       lexicon.ts (word lists as data), engine.ts (the lazy-loaded entry point).
                       cases.ts (main cases), cases.holdout.ts (held-out set), eval.ts and
                       __snapshots__/ (per-case parse results)
    seo.ts, site.ts    page metadata helpers and the site address
    db.ts              IndexedDB schema
    sync/              backup files, encryption, Google Drive
public/                icons, web app manifest, service worker
scripts/check-links.mjs
docs/screenshots/
```

## Adding a diary or condition

**A new diary:** add an entry to `TRACKERS` in `src/lib/trackers.ts`. Fields are defined as data (`scale`, `single`, `multi`, `number`, `time`, `text`, `bodymap`, `headmap` and so on), and the form, history, calendar, report and CSV pick it up automatically. Include a `why` explaining what doctors use it for, and link the source.

**A new condition:** add an entry to `CONDITIONS` in `src/lib/conditions.ts`. Every condition needs at least one NHS link. Write the summary in your own words, keep it short and plain, and only include facts the linked pages support. Then run `npm run check:links`.

**Fields can be optional detail.** Add `more: true` to a field to put it under "More details". A diary can also set `allDay` (`"optional"` adds an All day switch, `"always"` means the entry is for a day, not a time).

**Teaching the voice logger a word:** add it to `src/lib/voice/lexicon.ts`. Medicines, drinks, foods and symptoms are plain word lists there (plurals are made for you); compromise tags them and fuse.js uses the same lists for mangled spellings. A diary whose words are regular expressions (body parts, sleep, pain, mood) still has them in its extractor in `parse.ts`.

**Adding a voice example (a "case"):** add a line to `src/lib/voice/cases.ts`: `{ say: "took ibuprofen at 8am", expect: [e("medication", { name: "Ibuprofen" }, { at: "08:00" })] }`. `values` only needs the fields the case is about, `missing` lists what the form will still ask for, `suggest` says a "Did you mean ...?" is expected, and `expect: []` means nothing should be logged. Then:

1. `npm run voice:eval` prints the main score (must stay at 100%, with every case checked by `npm test`) and the held-out score, with every miss and why.
2. `npm run voice:snapshot` rewrites `src/lib/voice/__snapshots__/parse-results.json`. Look at the git diff: it shows exactly which utterances now parse differently. The snapshot test fails on any unrecorded change, so this step is deliberate.

**The held-out set** (`src/lib/voice/cases.holdout.ts`) is 80 or so utterances written without looking at the parser, to say how it copes with wording nobody tuned it to. Never change the parser to make one of them pass. If one keeps failing, copy it into `cases.ts`, fix the parser there, and note it in the commit. Correct a case only when its expectation is genuinely wrong. Its floor in `eval.test.ts` is lower than the main one on purpose, and its snapshot never fails a run. Where the parser is only *asking* ("Did you mean ibuprofen?"), the held-out report counts the case as right and shows how many were asked first, with the strict score underneath.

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
