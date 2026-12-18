import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-2xl space-y-4 leading-relaxed">
      <h1 className="text-3xl font-semibold tracking-tight">How privacy works</h1>
      <p className="text-lg text-muted-foreground">We never see your health information.</p>
      <h2 className="pt-2 text-xl font-semibold">Where your data lives</h2>
      <p>
        Chronicle is a static website. There is no Chronicle server, database or account. Everything you log is stored in your browser&apos;s own storage
        (IndexedDB) on your device.
      </p>
      <h2 className="pt-2 text-xl font-semibold">Backups and sync</h2>
      <p>
        If you choose to back up, the data goes straight from your browser to storage you control: a file you save (for example to iCloud Drive), or a hidden app
        folder in your own Google Drive. You can add a passphrase so it&apos;s encrypted before it leaves your device.
      </p>
      <h2 className="pt-2 text-xl font-semibold">No tracking</h2>
      <p>Chronicle doesn&apos;t use analytics, adverts or third-party trackers. Google&apos;s sign-in script is only loaded if you choose to connect Google Drive.</p>
      <h2 className="pt-2 text-xl font-semibold">Medical information</h2>
      <p>
        Chronicle is a diary and information tool. It doesn&apos;t diagnose or give medical advice. Condition information is summarised from, and linked to, the
        NHS website and NICE guidance. Chronicle is an independent, free project. It isn&apos;t part of, or endorsed by, the NHS or NICE.
      </p>
      <h2 className="pt-2 text-xl font-semibold">Open source</h2>
      <p>
        The code is public, so anyone can check these claims. <Link href="/settings/" className="underline">Manage your data in Settings.</Link>
      </p>
    </article>
  );
}
