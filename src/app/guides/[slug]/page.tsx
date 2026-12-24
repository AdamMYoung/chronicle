import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { GUIDES, getGuide } from "@/features/learn/guides";
import { TRACKERS } from "@/lib/trackers";
import { Badge } from "@/components/ui/badge";
import { JsonLd, breadcrumbs } from "@/components/json-ld";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) return {};
  return pageMetadata({ title: g.title, description: g.description, path: `/guides/${g.slug}/`, type: "article" });
}

function WhichDiary() {
  return (
    <div className="grid gap-3">
      {TRACKERS.map((t) => (
        <div key={t.id} className="rounded-2xl border bg-card p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold">{t.name}</h2>
            {t.duration && (
              <Badge variant="secondary" className="h-auto whitespace-normal py-0.5">
                {t.duration}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{t.why}</p>
          <Link href={`/log/${t.id}/`} className="mt-2 inline-block text-sm font-medium text-primary hover:underline">
            Start this diary →
          </Link>
        </div>
      ))}
    </div>
  );
}

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) notFound();
  const url = `${SITE_URL}/guides/${g.slug}/`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    mainEntityOfPage: url,
    headline: g.title,
    description: g.description,
    inLanguage: "en-GB",
    author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: { "@type": "ImageObject", url: `${SITE_URL}/icon-512.png` } },
    image: `${SITE_URL}/og.png`,
    citation: g.sources.map((s) => ({ "@type": "WebPage", name: s.label, url: s.url })),
  };
  return (
    <article className="mx-auto max-w-3xl">
      <JsonLd data={jsonLd} />
      <JsonLd
        data={breadcrumbs(
          [
            { name: "Home", path: "/" },
            { name: "Guides", path: "/guides/" },
            { name: g.title, path: `/guides/${g.slug}/` },
          ],
          SITE_URL,
        )}
      />
      <Link href="/guides/" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All guides
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight">{g.title}</h1>
      <p className="mt-2 text-lg text-muted-foreground">{g.description}</p>

      <div className="mt-8 grid gap-8">
        {g.slug === "which-diary" && <WhichDiary />}
        {g.sections.map((s) => (
          <section key={s.heading}>
            <h2 className="mb-2 text-xl font-semibold">{s.heading}</h2>
            {s.body?.map((p) => (
              <p key={p} className="mb-3 leading-relaxed">
                {p}
              </p>
            ))}
            {s.bullets && (
              <ul className="ml-5 list-disc space-y-2 leading-relaxed">
                {s.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <section className="mt-10 rounded-2xl border bg-muted/40 p-5">
        <h2 className="mb-2 font-semibold">Sources</h2>
        <ul className="grid gap-1.5">
          {g.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-primary hover:underline">
                <Badge variant="outline">{s.source}</Badge>
                {s.label}
                <ExternalLink className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
