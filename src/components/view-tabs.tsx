"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

const box = "no-print mb-5 inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-muted p-1";
const tab = (on: boolean) => cn("inline-flex min-h-10 shrink-0 items-center rounded-lg px-4 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50", on ? "bg-card shadow-sm" : "text-muted-foreground hover:text-foreground");

/** Switch between views of the same page. */
export function ViewTabs<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className={box}>
      {tabs.map((t) => (
        <button key={t.id} type="button" aria-pressed={t.id === value} onClick={() => onChange(t.id)} className={tab(t.id === value)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** The same look for two pages that show the same thing differently. */
export function PageTabs({ label, tabs, current }: { label: string; tabs: { href: string; label: string }[]; current: string }) {
  return (
    <nav aria-label={label} className={box}>
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.href === current ? "page" : undefined} className={tab(t.href === current)}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export const DIARY_VIEWS = [
  { href: "/history/", label: "List" },
  { href: "/calendar/", label: "Month" },
];
