"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";

/** A titled section that stays closed until wanted. A link to `#id` opens it. */
export function Disclosure({ id, icon: Icon, title, text, children }: { id: string; icon: LucideIcon; title: string; text?: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const read = () => {
      if (window.location.hash !== `#${id}`) return;
      setOpen(true);
      requestAnimationFrame(() => box.current?.scrollIntoView({ block: "start" }));
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [id]);
  return (
    <section ref={box} id={id} className="scroll-mt-18 rounded-2xl border bg-card">
      <h2>
        <button type="button" aria-expanded={open} aria-controls={`${id}-body`} onClick={() => setOpen((o) => !o)} className="flex min-h-16 w-full items-center gap-3 rounded-2xl p-4 text-left outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
          <Icon className="size-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{title}</span>
            {text && <span className="block text-sm text-muted-foreground">{text}</span>}
          </span>
          <ChevronDown className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </h2>
      {open && (
        <div id={`${id}-body`} className="grid gap-4 border-t p-4">
          {children}
        </div>
      )}
    </section>
  );
}
