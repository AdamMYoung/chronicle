import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AlertTriangle, ArrowLeft, BookOpenCheck, ExternalLink, Lightbulb } from "lucide-react";
import { CONDITIONS, getCondition } from "@/features/learn/conditions";
import { TRACKER_MAP } from "@/lib/trackers";
import { symptomLabel } from "@/lib/symptoms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { RefLink } from "@/components/references";
import { JsonLd, breadcrumbs } from "@/components/json-ld";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { AddQuestions } from "@/features/learn/add-questions";

export const dynamicParams = false;

export function generateStaticParams() {
  return CONDITIONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/conditions/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCondition(slug);
  if (!c) return {};
  return pageMetadata({ title: c.name, description: c.summary, path: `/conditions/${c.slug}/`, type: "article" });
}

export default async function ConditionPage({ params }: PageProps<"/conditions/[slug]">) {
  const { slug } = await params;
  const c = getCondition(slug);
  if (!c) notFound();
  const primary = c.nhs[0];
  const url = `${SITE_URL}/conditions/${c.slug}/`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MedicalWebPage",
    "@id": `${url}#page`,
    url,
    name: c.name,
    description: c.summary,
    inLanguage: "en-GB",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    about: {
      "@type": "MedicalCondition",
      name: c.name,
      ...(c.aka ? { alternateName: c.aka } : {}),
      sameAs: c.nhs.map((l) => l.url),
      signOrSymptom: c.symptoms.map((s) => ({ "@type": "MedicalSymptom", name: symptomLabel(s) })),
    },
    citation: [...c.nhs, ...(c.nice ?? [])].map((l) => ({ "@type": "WebPage", name: l.label, url: l.url })),
  };

  return (
    <article className="mx-auto max-w-3xl">
      <JsonLd data={jsonLd} />
      <JsonLd
        data={breadcrumbs(
          [
            { name: "Home", path: "/" },
            { name: "Conditions", path: "/conditions/" },
            { name: c.name, path: `/conditions/${c.slug}/` },
          ],
          SITE_URL,
        )}
      />
      <Link href="/conditions/" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All conditions
      </Link>
      <p className="text-sm text-muted-foreground">{c.category}</p>
      <h1 className="text-3xl font-semibold tracking-tight">{c.name}</h1>
      {c.aka && <p className="mt-1 text-sm text-muted-foreground">Also known as {c.aka.join(", ")}</p>}
      <p className="mt-4 text-lg leading-relaxed">{c.summary}</p>

      <a
        href={primary.url}
        target="_blank"
        rel="noreferrer"
        className="mt-5 flex items-center gap-3 rounded-2xl border-2 border-primary/40 bg-secondary/40 p-4 transition-colors hover:bg-secondary"
      >
        <BookOpenCheck className="size-5 shrink-0 text-primary" />
        <span className="flex-1">
          <span className="block font-semibold">Read the full NHS page on {primary.label}</span>
          <span className="block text-sm text-muted-foreground">Symptoms, causes, diagnosis and treatment on nhs.uk</span>
        </span>
        <ExternalLink className="size-4" />
      </a>

      {c.tip && (
        <Alert className="mt-5 border-amber-500/40 bg-amber-500/5">
          <Lightbulb className="text-amber-600" />
          <AlertTitle>Good to know</AlertTitle>
          <AlertDescription>{c.tip}</AlertDescription>
        </Alert>
      )}

      <div className="mt-6 grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle as="h2">Symptoms it can involve</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {c.symptoms.map((s) => (
              <Badge key={s} variant="secondary" className="h-7 px-3 text-sm font-normal">
                {symptomLabel(s)}
              </Badge>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle as="h2">What to record before an appointment</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <ul className="ml-5 list-disc space-y-1.5">
              {c.record.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              {c.trackers.map((t) => (
                <Link key={t} href={`/log/${t}/`} className="inline-flex min-h-10 items-center gap-2 rounded-full border bg-background px-4 text-sm font-medium hover:bg-accent">
                  Open {TRACKER_MAP[t].name.toLowerCase()}
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle as="h2">Tests you may hear about</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="ml-5 list-disc space-y-1.5">
              {c.tests.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted-foreground">You won&apos;t need every test. Your doctor will decide which ones make sense for you.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle as="h2">Questions you could ask</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <ul className="ml-5 list-disc space-y-1.5">
              {c.ask.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
            <AddQuestions questions={c.ask} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle as="h2">Sources & support</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-1">
            {c.nhs.map((l) => (
              <RefLink key={l.url} r={{ ...l, source: "NHS" }} />
            ))}
            {c.nice?.map((l) => (
              <RefLink key={l.url} r={{ ...l, source: "NICE" }} />
            ))}
            {c.support && (
              <div className="mt-3 grid gap-1">
                <p className="text-sm font-semibold">Charities & support</p>
                {c.support.map((s) => (
                  <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 py-1 text-sm text-primary hover:underline">
                    {s.label} <ExternalLink className="size-3.5" />
                  </a>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Alert>
          <AlertTriangle />
          <AlertDescription>
            Summarised in our own words from the NHS and NICE pages linked above. Chronicle is independent and isn&apos;t part of, or endorsed by, the NHS. This page can&apos;t diagnose you. If you&apos;re worried about a symptom, contact
            your GP or call{" "}
            <a className="underline" href="https://111.nhs.uk/" target="_blank" rel="noreferrer">
              NHS 111
            </a>
            . In an emergency, call 999.
          </AlertDescription>
        </Alert>
      </div>
    </article>
  );
}
