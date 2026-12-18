import { ExternalLink } from "lucide-react";
import type { Reference, Tracker } from "@/lib/trackers";
import { Badge } from "@/components/ui/badge";

export function RefLink({ r }: { r: Reference }) {
  return (
    <a
      href={r.url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 rounded-lg py-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
    >
      <Badge variant="outline" className="font-normal text-muted-foreground">
        {r.source === "NHS" ? "nhs.uk" : "nice.org.uk"}
      </Badge>
      {r.label}
      <ExternalLink className="size-3.5" />
    </a>
  );
}

export function References({ tracker }: { tracker: Tracker }) {
  if (!tracker.references.length) return null;
  return (
    <div className="grid gap-1 rounded-xl border bg-muted/40 p-4">
      <p className="text-sm font-semibold">Sources</p>
      {tracker.references.map((r) => (
        <RefLink key={r.url} r={r} />
      ))}
    </div>
  );
}
