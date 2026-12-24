import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";

/** A card that goes somewhere, saying what's there. */
export function LinkRow({ href, icon: Icon, title, text }: { href: string; icon: LucideIcon; title: string; text?: string }) {
  return (
    <Link href={href} className="group flex min-h-16 items-center gap-3 rounded-2xl border bg-card p-4 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50">
      <Icon className="size-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        {text && <span className="block text-sm text-muted-foreground">{text}</span>}
      </span>
      <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
