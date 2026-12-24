import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { GUIDES } from "@/features/learn/guides";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Guides", description: "Practical guides for getting heard and getting diagnosed.", path: "/guides/" });

export default function GuidesPage() {
  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Guides</h1>
        <p className="mt-1 max-w-2xl text-muted-foreground">Practical help for appointments, tests and getting your symptoms taken seriously.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {GUIDES.map((g) => (
          <Link key={g.slug} href={`/guides/${g.slug}/`} className="group flex flex-col rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-md">
            <h2 className="font-semibold">{g.title}</h2>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{g.description}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
              Read <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
