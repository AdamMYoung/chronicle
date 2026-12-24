"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

type Action = { label: string } & ({ href: string } | { onClick: () => void });

function ActionButton({ action, main }: { action: Action; main?: boolean }) {
  const look = { variant: main ? "default" : "outline", className: "h-11 px-4 text-base" } as const;
  return "href" in action ? (
    <Button {...look} render={<Link href={action.href} />} nativeButton={false}>
      {action.label}
    </Button>
  ) : (
    <Button {...look} onClick={action.onClick}>
      {action.label}
    </Button>
  );
}

/** One thing worth asking about, with one main answer and a way to say "not now". */
export function PromptCard({ icon: Icon, title, text, action, second, onLater, children }: { icon: LucideIcon; title: string; text?: React.ReactNode; action?: Action; second?: Action; onLater?: () => void; children?: React.ReactNode }) {
  return (
    <section className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-secondary/50 p-4">
      <Icon className="mt-0.5 size-5 shrink-0 text-primary" />
      <div className="grid min-w-0 flex-1 gap-3">
        <div>
          <h2 className="font-medium">{title}</h2>
          {text && <p className="text-sm text-muted-foreground">{text}</p>}
        </div>
        {children}
        {(action || second) && (
          <div className="flex flex-wrap gap-2">
            {action && <ActionButton action={action} main />}
            {second && <ActionButton action={second} />}
          </div>
        )}
      </div>
      {onLater && (
        <button type="button" onClick={onLater} aria-label={`Not now: ${title}`} className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
          <X className="size-4" />
        </button>
      )}
    </section>
  );
}
