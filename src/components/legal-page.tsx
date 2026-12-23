import Link from "next/link";

export const CONTACT_EMAIL = "adam@adammyoung.com";
export const LAST_UPDATED = "18 December 2026";

export interface LegalSection {
  heading: string;
  body?: React.ReactNode[];
  bullets?: React.ReactNode[];
}

/** Shared layout for the privacy policy and terms of use. */
export function LegalPage({ title, intro, sections, updated = LAST_UPDATED }: { title: string; updated?: string; intro: React.ReactNode; sections: LegalSection[] }) {
  return (
    <article className="mx-auto max-w-2xl leading-relaxed">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">Last updated {updated}</p>
      <div className="mt-4 rounded-2xl border bg-secondary/50 p-4">{intro}</div>

      <nav aria-label="On this page" className="mt-6 rounded-2xl border p-4 text-sm">
        <p className="mb-2 font-semibold">On this page</p>
        <ol className="ml-5 list-decimal space-y-1">
          {sections.map((s, i) => (
            <li key={s.heading}>
              <a href={`#s${i + 1}`} className="text-primary hover:underline">
                {s.heading}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-8 grid gap-8">
        {sections.map((s, i) => (
          <section key={s.heading} id={`s${i + 1}`} className="scroll-mt-20">
            <h2 className="mb-2 text-xl font-semibold">
              {i + 1}. {s.heading}
            </h2>
            {s.body?.map((p, j) => (
              <p key={j} className="mb-3">
                {p}
              </p>
            ))}
            {s.bullets && (
              <ul className="ml-5 list-disc space-y-2">
                {s.bullets.map((b, j) => (
                  <li key={j}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <p className="mt-10 text-sm text-muted-foreground">
        See also: <Link href="/privacy/" className="underline">Privacy policy</Link> · <Link href="/terms/" className="underline">Terms of use</Link>
      </p>
    </article>
  );
}

export function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">
      {children}
    </a>
  );
}

export function Mail() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary underline underline-offset-2">
      {CONTACT_EMAIL}
    </a>
  );
}
