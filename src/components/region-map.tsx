"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { regionLabel, type MapDef, type MapView, type Shape } from "@/lib/body-map";
import { Chip } from "./fields";

function ShapeEl({ shape, ...props }: { shape: Shape } & React.SVGProps<SVGRectElement & SVGEllipseElement & SVGPathElement>) {
  if (shape.kind === "rect") return <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.r} {...props} />;
  if (shape.kind === "path")
    return <path d={shape.d} transform={shape.mirrored ? "matrix(-1 0 0 1 200 0)" : undefined} {...(props as React.SVGProps<SVGPathElement>)} />;
  return <ellipse cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} {...props} />;
}

function SideLabels({ view }: { view: MapView }) {
  const leftOnViewerLeft = view.leftSide === "viewer-left";
  return (
    <>
      <text x={8} y={view.height - 6} className="fill-muted-foreground text-[11px] font-semibold">
        {leftOnViewerLeft ? "L" : "R"}
      </text>
      <text x={view.width - 8} y={view.height - 6} textAnchor="end" className="fill-muted-foreground text-[11px] font-semibold">
        {leftOnViewerLeft ? "R" : "L"}
      </text>
    </>
  );
}

/** Tap regions to select them. Keyboard: Tab to a region, Enter or Space to toggle. */
export function RegionMapPicker({
  map,
  value,
  onChange,
  label,
}: {
  map: MapDef;
  value: string[];
  onChange: (v: string[]) => void;
  label: string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-3 rounded-2xl border bg-card p-3 sm:max-w-md">
        {map.views.map((view) => (
          <figure key={view.name} className="grid gap-1">
            <svg viewBox={`0 0 ${view.width} ${view.height}`} className="h-auto w-full touch-manipulation select-none" role="group" aria-label={`${label}: ${view.name}`}>
              {view.outlineExtras?.map((x, i) => <ShapeEl key={i} shape={x} className="fill-muted stroke-border" strokeWidth={2} />)}
              {view.outline && <ShapeEl shape={view.outline} className="fill-muted stroke-border" strokeWidth={2} />}
              {view.regions.map((r) => {
                const selected = value.includes(r.id);
                const name = regionLabel(map, r.id);
                return (
                  <ShapeEl
                    key={`${view.name}-${r.id}`}
                    shape={r.shape}
                    role="checkbox"
                    aria-checked={selected}
                    aria-label={name}
                    tabIndex={0}
                    onClick={() => toggle(r.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggle(r.id);
                      }
                    }}
                    onPointerEnter={() => setHover(r.id)}
                    onPointerLeave={() => setHover(null)}
                    className={cn(
                      "cursor-pointer outline-none transition-colors focus-visible:stroke-ring",
                      view.outline ? "stroke-muted-foreground/30" : "stroke-card",
                      selected ? "fill-primary" : hover === r.id ? "fill-primary/35" : view.outline ? "fill-muted" : "fill-muted-foreground/20",
                    )}
                    strokeWidth={view.outline ? 1.2 : 3}
                    strokeDasharray={view.outline && !selected ? "3 3" : undefined}
                  >
                    <title>{name}</title>
                  </ShapeEl>
                );
              })}
              {view.decoration && (
                <path d={view.decoration} className="pointer-events-none fill-none stroke-muted-foreground/70" strokeWidth={2.2} strokeLinecap="round" />
              )}
              <SideLabels view={view} />
            </svg>
            <figcaption className="text-center text-xs text-muted-foreground">{view.name}</figcaption>
          </figure>
        ))}
      </div>
      <p className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
        {hover ? regionLabel(map, hover) : value.length ? "" : "Tap where it hurts. Tap again to remove."}
      </p>
      <div className="flex flex-wrap gap-2">
        {map.extras.map((x) => (
          <Chip key={x.value} selected={value.includes(x.value)} onClick={() => toggle(x.value)}>
            {x.label}
          </Chip>
        ))}
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="Selected">
          {value.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => toggle(id)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground"
            >
              {regionLabel(map, id)}
              <X className="size-3.5" aria-label="remove" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Read-only heat map: darker = logged more often. Uses one hue (the primary
 * colour) at increasing strength, with counts in tooltips and a list beside it.
 */
export function RegionHeatMap({ map, counts, className }: { map: MapDef; counts: Record<string, number>; className?: string }) {
  const max = Math.max(1, ...Object.values(counts));
  const ranked = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  return (
    <div className={cn("grid gap-4", className)}>
      <div className="grid max-w-sm grid-cols-2 gap-3">
        {map.views.map((view) => (
          <figure key={view.name} className="grid gap-1">
            <svg viewBox={`0 0 ${view.width} ${view.height}`} className="h-auto w-full" role="img" aria-label={`${view.name} view`}>
              {view.outlineExtras?.map((x, i) => <ShapeEl key={i} shape={x} className="fill-muted stroke-border" strokeWidth={2} />)}
              {view.outline && <ShapeEl shape={view.outline} className="fill-muted stroke-border" strokeWidth={2} />}
              {view.regions.map((r) => {
                const n = counts[r.id] ?? 0;
                return (
                  <ShapeEl
                    key={`${view.name}-${r.id}`}
                    shape={r.shape}
                    className={cn(view.outline ? "stroke-muted-foreground/30" : "stroke-card", n ? "fill-primary" : view.outline ? "fill-muted" : "fill-muted-foreground/15")}
                    fillOpacity={n ? 0.2 + 0.8 * (n / max) : 1}
                    strokeWidth={view.outline ? 1.2 : 3}
                    strokeDasharray={view.outline && !n ? "3 3" : undefined}
                  >
                    <title>{`${regionLabel(map, r.id)}: ${n}`}</title>
                  </ShapeEl>
                );
              })}
              {view.decoration && (
                <path d={view.decoration} className="pointer-events-none fill-none stroke-muted-foreground/70" strokeWidth={2.2} strokeLinecap="round" />
              )}
              <SideLabels view={view} />
            </svg>
            <figcaption className="text-center text-xs text-muted-foreground">{view.name}</figcaption>
          </figure>
        ))}
      </div>
      {ranked.length > 0 && (
        <table className="h-fit w-full text-sm">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1 font-medium">Where</th>
              <th className="py-1 text-right font-medium">Times</th>
            </tr>
          </thead>
          <tbody>
            {ranked.slice(0, 10).map(([id, n]) => (
              <tr key={id} className="border-t">
                <td className="py-1">{regionLabel(map, id)}</td>
                <td className="py-1 text-right tabular-nums">{n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
