"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Info, Search } from "lucide-react";
import { CATEGORIES, CONDITIONS } from "@/lib/conditions";
import { SYMPTOMS, symptomLabel } from "@/lib/symptoms";
import { symptomStats } from "@/lib/insights";
import { useEntries } from "@/hooks/use-data";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Chip } from "@/components/fields";
import { PageHeader } from "@/components/tracker-ui";

const usedSymptoms = new Set(CONDITIONS.flatMap((c) => c.symptoms));

export function ConditionsBrowser() {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const entries = useEntries({ types: ["symptom"] });
  const mine = useMemo(() => symptomStats(entries ?? []).filter((s) => usedSymptoms.has(s.id)).slice(0, 8), [entries]);

  const q = query.trim().toLowerCase();
  const results = CONDITIONS.filter((c) => {
    const text = `${c.name} ${(c.aka ?? []).join(" ")} ${c.summary}`.toLowerCase();
    if (q && !text.includes(q)) return false;
    return picked.every((p) => c.symptoms.includes(p));
  });

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <>
      <PageHeader
        title="Conditions"
        description="Plain-English summaries of chronic conditions that are often slow to diagnose – what to record, tests you may hear about and questions to ask. Every page links to the NHS page it's based on."
      />

      <Alert className="mb-6">
        <Info />
        <AlertDescription>
          This information can help you talk to your doctor. It can&apos;t tell you what you have. Many conditions share the same symptoms, and some
          people have more than one.
        </AlertDescription>
      </Alert>

      <div className="mb-6 grid gap-4 rounded-2xl border bg-card p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search conditions" className="h-11 pl-9 text-base" />
        </div>
        {mine.length > 0 && (
          <div className="grid gap-2">
            <p className="text-sm font-medium">Your most-logged symptoms</p>
            <div className="flex flex-wrap gap-2">
              {mine.map((s) => (
                <Chip key={s.id} selected={picked.includes(s.id)} onClick={() => toggle(s.id)}>
                  {s.label}
                </Chip>
              ))}
            </div>
          </div>
        )}
        <details>
          <summary className="cursor-pointer text-sm font-medium">Explore by symptom</summary>
          <div className="mt-3 flex flex-wrap gap-2">
            {SYMPTOMS.filter((s) => usedSymptoms.has(s.id)).map((s) => (
              <Chip key={s.id} selected={picked.includes(s.id)} onClick={() => toggle(s.id)} className="min-h-9 px-3 text-xs">
                {s.label}
              </Chip>
            ))}
          </div>
        </details>
        {picked.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Showing conditions that can involve {picked.map(symptomLabel).join(" + ").toLowerCase()}.{" "}
            <button className="underline" onClick={() => setPicked([])}>
              Clear
            </button>
          </p>
        )}
      </div>

      {results.length === 0 && <p className="text-muted-foreground">No conditions match. Try fewer symptoms.</p>}

      <div className="grid gap-8">
        {CATEGORIES.map((cat) => {
          const list = results.filter((c) => c.category === cat);
          if (!list.length) return null;
          return (
            <section key={cat}>
              <h2 className="mb-3 text-lg font-semibold">{cat}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {list.map((c) => (
                  <Link key={c.slug} href={`/conditions/${c.slug}/`} className="rounded-2xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold">{c.name}</h3>
                      <Badge variant="outline" className="shrink-0 border-[#005eb8] text-[#005eb8] dark:border-sky-400 dark:text-sky-300">
                        NHS
                      </Badge>
                    </div>
                    <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{c.summary}</p>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
