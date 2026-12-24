"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** A whole row to tick or untick. */
export function CheckRow({ on, onChange, icon, title, text }: { on: boolean; onChange: (on: boolean) => void; icon?: React.ReactNode; title: React.ReactNode; text?: React.ReactNode }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={cn("flex min-h-14 w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50", on ? "border-primary bg-accent" : "bg-card hover:bg-accent/50")}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        {text && <span className="block text-sm text-muted-foreground">{text}</span>}
      </span>
      <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-full border", on ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
        {on && <Check className="size-4" />}
      </span>
    </button>
  );
}
