# Chronicle

A free symptom diary for people living with chronic illness.

GPs often ask people to keep diaries before they'll investigate further: food diaries, stool diaries, headache diaries, bladder diaries, period diaries. Chronicle puts them all in one place, shows patterns, and turns them into a one-page report to take to an appointment. It also has plain-English pages on conditions that are often slow to diagnose, each linked to the NHS page it's based on.

- **No sign-up.** Open it and start logging.
- **Your data stays with you.** Everything is stored in your browser. There is no Chronicle server or database.
- **Back up to storage you already have.** Google Drive (a hidden app folder in your own Drive) or a backup file you save to iCloud Drive, Files, OneDrive or anywhere else. Optional passphrase encryption happens on your device before anything leaves it.
- **Works on phone and desktop**, can be installed to your home screen, and works offline.

> Chronicle is a diary and information tool. It does not diagnose and is not a medical device.

## What's in it

**13 diaries**, each with a short note on why doctors ask for it and how long to keep it:

| Diary | Based on |
| --- | --- |
| Symptoms (with impact on daily life) | |
| Food & drink | NHS IBS advice, NICE CG61 |
| Bowel (Bristol Stool Scale) | NICE CG61 |
| Headache (8+ weeks, painkiller days) | NICE CG150 |
| Pain | NICE NG193 |
| Energy & activity (crashes after effort) | NICE NG206 |
| Sleep | NHS insomnia |
| Period & cycle (flow, clots, pain) | NHS heavy periods, NICE NG73 |
| Bladder (3+ days) | NICE QS77 |
| Medicines & supplements | |
| Lying & standing heart rate | NHS PoTS |
| Mood & stress | |
| Appointments & tests | |

**Ways to see your data**

- **Today**: quick log buttons, today's entries, last 7 days at a glance
- **History**: searchable, filterable list
- **Calendar**: month view shaded by how bad each day was
- **Insights**: daily charts, most frequent symptoms, Bristol stool chart, cycle lengths, headache and painkiller days per month (with the NICE medication overuse thresholds), and a simple "what tends to come before a bad day" comparison
- **GP report**: pick a date range, add what you want from the appointment, then print, save as PDF or download a CSV

**Information**

- 33 condition pages (IBS, coeliac disease, endometriosis, ME/CFS, PoTS, lupus and more), written in our own words, each linking to the NHS page and NICE guidance it's based on, plus UK charities
- Guides: which diary you need, getting the most from a GP appointment, what to do if you feel you're not being listened to, getting ready for common tests, when to get urgent help

## How it's built

- [Next.js](https://nextjs.org) 16 (App Router) exported as a **fully static site** (`output: "export"`)
- [Tailwind CSS](https://tailwindcss.com) 4 and [shadcn/ui](https://ui.shadcn.com) (Base UI)
- [Dexie](https://dexie.org) over IndexedDB for local storage
- [Recharts](https://recharts.org) for charts, [lucide](https://lucide.dev) icons
- Web Crypto (PBKDF2 + AES-256-GCM) for optional encrypted backups
- Google Identity Services + Drive REST API (`drive.appdata` scope) for Google Drive sync, called straight from the browser

```
src/
  app/            pages (today, log, history, calendar, insights, report, conditions, guides, settings)
  components/     app shell, form fields, charts, shadcn/ui components
  lib/
    trackers.ts   every diary, defined as data (add a diary here, no new UI needed)
    symptoms.ts   shared symptom list
    conditions.ts conditions library content + NHS/NICE links
    guides.ts     guide content + sources
    insights.ts   on-device analysis
    db.ts         IndexedDB schema
    sync/         backup files, encryption, Google Drive sync
scripts/
  check-links.mjs checks every NHS/NICE/charity link still works
```

## Running it locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in ./out
npm run check:links
```

## Setting up Google Drive sync (optional)

Without this, everything else works and people can still back up with a file.

1. In [Google Cloud Console](https://console.cloud.google.com), create a project and enable the **Google Drive API**.
2. Set up the OAuth consent screen and add the scope `https://www.googleapis.com/auth/drive.appdata`. It's a non-sensitive scope, so only basic verification is needed.
3. Create an **OAuth client ID** of type *Web application*. Add your site's origin (and `http://localhost:3000`) under *Authorised JavaScript origins*.
4. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.

The client ID is public by design. There is no client secret, because there is no server.

## Deploying

`npm run build` produces a plain static site in `out/`. Host it anywhere that serves static files: Vercel, Cloudflare Pages, Netlify or GitHub Pages. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` at build time if you want Drive sync.

## Content and medical safety

- Condition and guide text is written in our own words. It summarises and links to the NHS website and NICE guidance rather than copying them. NHS website content is Crown copyright.
- The app signposts. It never scores, ranks or estimates how likely a condition is. Under MHRA guidance, software that only records patient data (like a diary) isn't usually a medical device. Adding symptom-checker style scoring would change that, so don't add it without a regulatory review.
- Safety prompts (for example, blood in poo or chest pain) link to the relevant NHS page and to 111/999.
- Run `npm run check:links` before releases. CI also runs it every week.

## Contributing

Issues and pull requests are welcome, especially from people with lived experience and from clinicians willing to review content. See [ROADMAP.md](./ROADMAP.md) for what's planned.

## Licence

[MIT](./LICENSE)
