"use client";

import { useMemo, useRef, useState } from "react";
import { axisOf, buzz, stepAt } from "@/lib/gestures";
import { Check, Plus, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BRISTOL, type Option } from "@/lib/trackers";
import { SYMPTOMS, SYMPTOM_GROUPS, symptomLabel } from "@/lib/symptoms";

export function Chip({
  selected,
  onClick,
  children,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition outline-none active:scale-95 focus-visible:ring-3 focus-visible:ring-ring/50",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-card text-foreground hover:bg-accent",
        className,
      )}
    >
      {selected && <Check className="size-3.5" />}
      {children}
    </button>
  );
}

export function SingleSelect({
  options,
  value,
  onChange,
}: {
  options: Option[];
  value: string | undefined;
  onChange: (v: string | undefined) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group">
      {options.map((o) => (
        <Chip key={o.value} selected={value === o.value} onClick={() => onChange(value === o.value ? undefined : o.value)}>
          {o.label}
        </Chip>
      ))}
    </div>
  );
}

export function MultiSelect({
  options,
  value,
  onChange,
  allowCustom,
}: {
  options: Option[];
  value: string[];
  onChange: (v: string[]) => void;
  allowCustom?: boolean;
}) {
  const [custom, setCustom] = useState("");
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  const customValues = value.filter((v) => v.startsWith("custom:"));
  const addCustom = () => {
    const t = custom.trim();
    if (!t) return;
    const v = `custom:${t}`;
    if (!value.includes(v)) onChange([...value, v]);
    setCustom("");
  };
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2" role="group">
        {options.map((o) => (
          <Chip key={o.value} selected={value.includes(o.value)} onClick={() => toggle(o.value)}>
            {o.label}
          </Chip>
        ))}
        {customValues.map((v) => (
          <Chip key={v} selected onClick={() => toggle(v)}>
            {v.slice(7)}
          </Chip>
        ))}
      </div>
      {allowCustom && (
        <div className="flex max-w-sm gap-2">
          <Input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder="Add your own"
            className="h-10"
          />
          <Button type="button" variant="outline" className="h-10" onClick={addCustom} aria-label="Add">
            <Plus />
          </Button>
        </div>
      )}
    </div>
  );
}

export function ScalePicker({
  value,
  onChange,
  min = 0,
  max = 10,
  lowLabel,
  highLabel,
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  min?: number;
  max?: number;
  lowLabel?: string;
  highLabel?: string;
}) {
  const steps = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  // Tap a number, or slide along to it. A slide only counts on letting go, because some forms move on at the first answer.
  const [sliding, setSliding] = useState<number | null>(null);
  const touch = useRef<{ x: number; y: number; axis: "x" | "y" | null } | null>(null);
  const slid = useRef(false);
  const shown = sliding ?? value;
  const hue = (n: number) => `oklch(0.62 0.14 ${190 - ((n - min) / (max - min)) * 170})`;
  return (
    <div className="grid gap-1.5">
      <div
        className="touch-row relative grid touch-pan-y grid-cols-11 gap-1"
        role="radiogroup"
        onPointerDown={(e) => {
          slid.current = false;
          touch.current = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, axis: null } : null;
        }}
        onPointerMove={(e) => {
          const t = touch.current;
          if (!t || t.axis === "y") return;
          if (!t.axis) {
            t.axis = axisOf(e.clientX - t.x, e.clientY - t.y);
            if (t.axis !== "x") return;
            slid.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          const box = e.currentTarget.getBoundingClientRect();
          const n = stepAt(e.clientX, box.left, box.width, min, max);
          if (n !== sliding) {
            buzz(6);
            setSliding(n);
          }
        }}
        onPointerUp={() => {
          touch.current = null;
          if (sliding === null) return;
          if (sliding !== value) onChange(sliding);
          setSliding(null);
        }}
        onPointerCancel={() => {
          touch.current = null;
          setSliding(null);
        }}
        onClickCapture={(e) => {
          if (!slid.current) return;
          slid.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {/* Above the finger, where it can be seen. */}
        {sliding !== null && (
          <span aria-hidden className="pointer-events-none absolute bottom-full z-10 mb-2 grid size-14 -translate-x-1/2 place-items-center rounded-full text-2xl font-bold text-white shadow-lg" style={{ left: `clamp(1.75rem, ${((sliding - min + 0.5) / steps.length) * 100}%, calc(100% - 1.75rem))`, background: hue(sliding) }}>
            {sliding}
          </span>
        )}
        {steps.map((n) => {
          const selected = shown === n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${n}${n === min && lowLabel ? ` (${lowLabel})` : ""}${n === max && highLabel ? ` (${highLabel})` : ""}`}
              onClick={() => onChange(selected ? undefined : n)}
              className={cn(
                "h-11 rounded-lg border text-sm font-semibold tabular-nums transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                selected ? "scale-105 border-transparent text-white shadow-md" : "bg-card hover:bg-accent",
              )}
              style={selected ? { background: hue(n) } : undefined}
            >
              {n}
            </button>
          );
        })}
      </div>
      {(lowLabel || highLabel) && (
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{lowLabel}</span>
          <span>{highLabel}</span>
        </div>
      )}
    </div>
  );
}

function StoolIcon({ type }: { type: number }) {
  // Simple abstract shapes – not a reproduction of any copyrighted chart.
  const c = "currentColor";
  const shapes: Record<number, React.ReactNode> = {
    1: (
      <>
        {[8, 20, 32, 44].map((x, i) => (
          <circle key={x} cx={x} cy={i % 2 ? 14 : 10} r="4.5" fill={c} />
        ))}
      </>
    ),
    2: <path d="M4 12c0-4 4-5 8-5s5 3 9 3 5-3 9-3 5 2 9 2 7 2 7 5-3 5-7 5-5-2-9-2-5 3-9 3-5-3-9-3-8-1-8-5z" fill={c} />,
    3: (
      <>
        <rect x="3" y="6" width="44" height="12" rx="6" fill={c} />
        <path d="M13 6v4M22 18v-4M31 6v5M39 18v-4" stroke="var(--card)" strokeWidth="1.5" />
      </>
    ),
    4: <rect x="3" y="7" width="44" height="10" rx="5" fill={c} />,
    5: (
      <>
        {[9, 24, 39].map((x) => (
          <ellipse key={x} cx={x} cy="12" rx="6.5" ry="5" fill={c} />
        ))}
      </>
    ),
    6: <path d="M5 14c2-6 6-2 8-6s5 3 8 1 4-4 7-1 4 3 7 0 6 2 7 5-4 4-7 3-4 3-7 1-5 2-8 1-5 1-8 0-8 2-7-4z" fill={c} opacity="0.85" />,
    7: <path d="M3 14c6-4 10 4 16 0s10 4 16 0 8 2 12 0" stroke={c} strokeWidth="3" fill="none" strokeLinecap="round" />,
  };
  return (
    <svg viewBox="0 0 50 24" className="h-6 w-12 text-amber-800/80 dark:text-amber-300/80" aria-hidden>
      {shapes[type]}
    </svg>
  );
}

export function BristolPicker({ value, onChange }: { value: number | undefined; onChange: (v: number | undefined) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
      {BRISTOL.map((b) => {
        const selected = value === b.type;
        return (
          <button
            key={b.type}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(selected ? undefined : b.type)}
            className={cn(
              "flex min-h-14 items-center gap-3 rounded-xl border bg-card px-3 py-2 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50",
              selected && "border-primary bg-accent ring-2 ring-primary",
            )}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold">{b.type}</span>
            <span className="flex-1">
              <span className="block text-sm font-medium">{b.label}</span>
              <span className="block text-xs text-muted-foreground">{b.meaning}</span>
            </span>
            <StoolIcon type={b.type} />
          </button>
        );
      })}
    </div>
  );
}

export function SymptomPicker({
  value,
  onChange,
  recent = [],
}: {
  value: string[];
  onChange: (v: string[]) => void;
  recent?: string[];
}) {
  const [query, setQuery] = useState("");
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => (q ? SYMPTOMS.filter((s) => s.label.toLowerCase().includes(q)) : SYMPTOMS), [q]);
  const recentToShow = recent.filter((r) => !value.includes(r)).slice(0, 8);

  return (
    <div className="grid gap-4">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="Selected symptoms">
          {value.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => toggle(id)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground"
            >
              {symptomLabel(id)}
              <X className="size-3.5" aria-label="remove" />
            </button>
          ))}
        </div>
      )}
      {recentToShow.length > 0 && !q && (
        <div className="grid gap-2">
          <p className="text-xs font-medium text-muted-foreground">Your usual symptoms</p>
          <div className="flex flex-wrap gap-2">
            {recentToShow.map((id) => (
              <Chip key={id} selected={false} onClick={() => toggle(id)}>
                {symptomLabel(id)}
              </Chip>
            ))}
          </div>
        </div>
      )}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search symptoms" className="h-10 pl-9" />
      </div>
      <div className="grid max-h-80 gap-4 overflow-y-auto rounded-xl border bg-muted/40 p-3">
        {SYMPTOM_GROUPS.map((group) => {
          const items = filtered.filter((s) => s.group === group);
          if (!items.length) return null;
          return (
            <div key={group} className="grid gap-2">
              <p className="text-xs font-semibold text-muted-foreground">{group}</p>
              <div className="flex flex-wrap gap-2">
                {items.map((s) => (
                  <Chip key={s.id} selected={value.includes(s.id)} onClick={() => toggle(s.id)}>
                    {s.label}
                  </Chip>
                ))}
              </div>
            </div>
          );
        })}
        {q && (
          <Button
            type="button"
            variant="outline"
            className="h-10 justify-start"
            onClick={() => {
              toggle(`custom:${query.trim()}`);
              setQuery("");
            }}
          >
            <Plus /> Add &ldquo;{query.trim()}&rdquo;
          </Button>
        )}
      </div>
    </div>
  );
}

export function NumberField({
  value,
  onChange,
  unit,
  min,
  max,
  step,
  presets,
  id,
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  presets?: number[];
  id: string;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex max-w-xs items-center gap-2">
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          className="h-11 text-base"
          value={value ?? ""}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
        />
        {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
      </div>
      {presets && (
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <Chip key={p} selected={value === p} onClick={() => onChange(value === p ? undefined : p)} className="min-h-9 px-3">
              {p}
              {unit ? ` ${unit === "hours" ? "h" : unit}` : ""}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}
