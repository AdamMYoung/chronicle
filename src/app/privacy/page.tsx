import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Ext, LegalPage, Mail, type LegalSection } from "@/components/legal-page";

export const metadata: Metadata = pageMetadata({ title: "Privacy policy", description: "How Chronicle handles your information. Short version: your diary stays on your device and we never see it.", path: "/privacy/" });

const sections: LegalSection[] = [
  {
    heading: "Who we are",
    body: [
      <>
        Chronicle is a free, open-source symptom diary run by Adam Young, an individual based in the United Kingdom. In this policy, &ldquo;we&rdquo; and
        &ldquo;us&rdquo; mean Adam Young. You can contact us at <Mail />.
      </>,
      <>Chronicle is independent. It isn&apos;t part of, or endorsed by, the NHS, NICE or any other organisation it links to.</>,
    ],
  },
  {
    heading: "The short version",
    bullets: [
      "There's no account and no sign-up.",
      "Everything you log stays in your browser on your device. We don't have a server or database, so we can't see, copy, sell or share your diary.",
      "If you choose to back up or sync, your data goes straight from your browser to storage you control, such as your own Google Drive or a file you save.",
      "We don't use analytics, adverts, tracking cookies or third-party trackers.",
    ],
  },
  {
    heading: "Your diary entries",
    body: [
      <>
        Everything you enter (symptoms, food, bowel, headache, pain, sleep, period, bladder, medicines, heart rate, mood, daily life, test results and appointment notes, plus your
        diary plans, usuals, timeline, settings, any backup passphrase and the name and questions you add to a GP report) is saved in your browser&apos;s own storage, called IndexedDB, on the device you&apos;re using. It isn&apos;t sent to us.
      </>,
      <>
        Some of this is health information, which the law treats as especially sensitive. Because it never reaches us, we don&apos;t process it. You stay in
        control of it, on your own device.
      </>,
      <>
        Your browser can delete website storage, for example if your device runs low on space or you clear your browsing data. We can&apos;t recover it for you,
        so please keep a backup (see below). After your first entry, Chronicle asks your browser to keep it.
      </>,
    ],
  },
  {
    heading: "Speaking to Chronicle",
    body: [
      <>
        The &ldquo;Say or type what to log&rdquo; page can listen to you if you tap the microphone button and allow it. Chronicle itself never records, stores or
        sends your voice. Your browser turns the sound into text, and Chronicle then works out what you mean on your device using simple rules, not AI.
      </>,
      <>
        To do that, your browser may send the sound to its maker&apos;s speech service: Google (Chrome), Apple (Safari) or Microsoft (Edge). Their privacy
        policy then applies. Chronicle asks you before this first happens, and remembers your yes on this device until you delete all data. Where your browser
        can do it on the device, Chronicle asks it to instead. If you&apos;d rather no sound leaves your device, type: what you type isn&apos;t sent anywhere. The
        microphone stays off until you tap the button.
      </>,
    ],
  },
  {
    heading: "Backups and sync",
    body: [
      <>Backups are optional. There are two ways to make one:</>,
    ],
    bullets: [
      <>
        <strong>Backup file.</strong> Chronicle creates a file on your device, which you can save wherever you like, such as iCloud Drive, Files, OneDrive or a
        USB stick. We never receive it.
      </>,
      <>
        <strong>Google Drive.</strong> If you connect Google Drive, your browser talks directly to Google. Your data is saved in a hidden app folder in your own
        Google Drive. We don&apos;t receive it, and Google&apos;s own{" "}
        <Ext href="https://policies.google.com/privacy">privacy policy</Ext> applies to what Google stores.
      </>,
      <>
        <strong>Encryption.</strong> If you set a passphrase, backups and Drive copies are encrypted on your device before they leave it, so the storage provider
        can&apos;t read them. The passphrase is kept only on your device. If you lose it, encrypted copies can&apos;t be recovered.
      </>,
    ],
  },
  {
    heading: "Google user data",
    body: [
      <>
        If you connect Google Drive, Chronicle asks Google for one permission, <code className="rounded bg-muted px-1 text-sm">drive.appdata</code>. This only
        lets Chronicle create, read and update its own file in a hidden app folder in your Drive. It can&apos;t see, open or change anything else in your Drive.
      </>,
      <>
        So that the Connect button works first time, the Settings page loads Google&apos;s sign-in script when Drive sync is available, even if you never
        connect. Once you have connected, it loads on every page, so that Sync works in one tap. As with any request to Google, Google can see your IP address
        when it loads. Loading it sends nothing from your diary.
      </>,
      <>
        Chronicle uses this access only to save and load your own Chronicle backup, in your browser, so you can keep your devices in step. The data is not sent to
        us, is not used for advertising, is not sold, and is not used to train AI models. Access tokens are held in your browser&apos;s memory for up to an hour
        and are not stored.
      </>,
      <>
        Chronicle&apos;s use and transfer of information received from Google APIs will adhere to the{" "}
        <Ext href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</Ext>, including the Limited Use
        requirements.
      </>,
      <>
        You can disconnect at any time in Chronicle&apos;s Settings, and delete Chronicle&apos;s copy from your Drive there. If Chronicle can&apos;t remove its
        own access when you disconnect, it tells you. You can always remove it yourself in your{" "}
        <Ext href="https://myaccount.google.com/permissions">Google Account settings</Ext>.
      </>,
    ],
  },
  {
    heading: "Information our hosting provider handles",
    body: [
      <>
        Chronicle&apos;s web pages are hosted by <Ext href="https://vercel.com/legal/privacy-policy">Vercel Inc.</Ext> Like any website host, Vercel
        receives the technical details your browser sends when it loads a page, such as your IP address, browser type and the page requested. Vercel is a
        company in the United States, so this information is handled there. It uses it
        to deliver the site, keep it secure and fix problems, and keeps it for a limited time under its own policy.
      </>,
      <>
        This means the host can see which page is opened, and so which diary (for example the bowel or period diary), along with your IP address. The day or
        entry you&apos;re looking at is kept after a # in the address, which your browser doesn&apos;t send. After your first visit, your browser also downloads the
        rest of Chronicle&apos;s pages so they work offline.
      </>,
      <>
        This happens when the page is loaded. It never includes what you wrote in your diary, which isn&apos;t sent to the host. We don&apos;t use these logs to
        identify or track you. Our lawful basis is our legitimate interest in running a secure website.
      </>,
    ],
  },
  {
    heading: "Cookies and similar storage",
    body: [
      <>Chronicle doesn&apos;t set any cookies. It uses your browser&apos;s storage only for things it needs to work:</>,
    ],
    bullets: [
      "IndexedDB, to store your diary entries and settings",
      "Local storage, to remember light or dark mode, the diaries you picked to filter History, and your yes to the microphone",
      "A service worker cache, so the app works offline. This holds the app's own pages and files, not your diary.",
    ],
  },
  {
    heading: "Links to other websites",
    body: [
      <>
        Chronicle links to the NHS website, NICE, charities and other sites. When you follow a link you leave Chronicle, and that site&apos;s own privacy policy
        applies. Chronicle sends no referrer information, so those sites aren&apos;t told which Chronicle page you came from.
      </>,
    ],
  },
  {
    heading: "Children",
    body: [
      <>
        Chronicle is designed for adults. Under-16s can use it with the help of a parent or carer. Because we don&apos;t collect diary data, we don&apos;t knowingly
        hold information about anyone, including children.
      </>,
    ],
  },
  {
    heading: "Your rights and choices",
    body: [
      <>
        Your diary is already in your hands. You can view and edit any entry, export everything as a backup file or CSV, and delete everything on your device in{" "}
        <Link href="/settings/" className="text-primary underline underline-offset-2">
          Settings
        </Link>
        .
      </>,
      <>
        Under UK data protection law you have rights over any personal information we hold, including the right to see it, correct it and have it deleted.
        Because we don&apos;t hold your diary, these requests will usually be about Vercel&apos;s technical logs. Email <Mail /> and we&apos;ll help.
      </>,
      <>
        If you&apos;re unhappy with how your information has been handled, you can complain to the Information Commissioner&apos;s Office at{" "}
        <Ext href="https://ico.org.uk/make-a-complaint/">ico.org.uk</Ext>.
      </>,
    ],
  },
  {
    heading: "Changes to this policy",
    body: [
      <>
        If we change how Chronicle handles information, we&apos;ll update this page and the date at the top. Chronicle is open source, so you can see every change
        in the <Ext href="https://github.com/AdamMYoung/chronicle">code on GitHub</Ext>.
      </>,
    ],
  },
  {
    heading: "Contact",
    body: [<>Questions about privacy? Email <Mail />.</>],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="24 December 2026"
      intro={
        <p>
          <strong>Your diary stays on your device. We never see it.</strong> Chronicle has no accounts and no database. This page explains the few things that do
          leave your device, and only when you choose.
        </p>
      }
      sections={sections}
    />
  );
}
