"use client";

import { useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { useLongPress } from "@/hooks/use-long-press";
import { EDGE, axisOf, buzz, swipeDistance } from "@/lib/gestures";
import { cn } from "@/lib/utils";

export interface SwipeAction {
  label: string;
  icon: LucideIcon;
  danger?: boolean;
  /** The row slides away before `run`, for things that remove it. */
  leaves?: boolean;
  run: () => void;
}

/**
 * A row to swipe or hold. `left` runs when it is pushed to the left, `right`
 * when pushed to the right. Touch only: with a mouse or keyboard the same
 * things have to be on a button in the row.
 */
export function SwipeRow({ left, right, onHold, children, className }: { left?: SwipeAction; right?: SwipeAction; onHold?: () => void; children: React.ReactNode; className?: string }) {
  const body = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number; axis: "x" | "y" | null; width: number } | null>(null);
  const swiped = useRef(false);
  const [side, setSide] = useState<"left" | "right" | null>(null);
  const [armed, setArmed] = useState(false);
  const hold = useLongPress(onHold);

  const slide = (x: number, animate: boolean) => {
    const el = body.current;
    if (!el) return;
    el.style.transition = animate ? "transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1)" : "none";
    el.style.transform = x ? `translateX(${x}px)` : "";
  };
  const reset = () => {
    touch.current = null;
    slide(0, true);
    setArmed(false);
  };
  const action = side === "left" ? left : side === "right" ? right : undefined;

  return (
    <div
      className={cn("relative touch-pan-y overflow-hidden rounded-xl", className)}
      onPointerDown={(e) => {
        swiped.current = false;
        hold.onPointerDown(e);
        if (e.pointerType === "mouse" || !e.isPrimary || (!left && !right)) return;
        if (e.clientX < EDGE || e.clientX > window.innerWidth - EDGE) return;
        touch.current = { x: e.clientX, y: e.clientY, axis: null, width: e.currentTarget.clientWidth };
      }}
      onPointerMove={(e) => {
        hold.onPointerMove(e);
        const t = touch.current;
        if (!t || t.axis === "y") return;
        const dx = e.clientX - t.x;
        if (!t.axis) {
          t.axis = axisOf(dx, e.clientY - t.y);
          if (t.axis !== "x") return;
          swiped.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        const to = dx < 0 ? "left" : "right";
        const can = to === "left" ? left : right;
        // Nothing that way: give a little, so it feels stuck and not broken.
        slide(can ? dx : dx * 0.12, false);
        setSide(can ? to : null);
        const now = !!can && Math.abs(dx) > swipeDistance(t.width);
        if (now !== armed) {
          if (now) buzz();
          setArmed(now);
        }
      }}
      onPointerUp={() => {
        hold.onPointerUp();
        const t = touch.current;
        if (t?.axis !== "x" || !armed || !action) return reset();
        touch.current = null;
        if (action.leaves) {
          slide(side === "left" ? -t.width : t.width, true);
          setTimeout(() => {
            action.run();
            // Still here if it came straight back, or was never removed.
            setTimeout(reset, 400);
          }, 180);
        } else {
          reset();
          action.run();
        }
      }}
      onPointerCancel={() => {
        hold.onPointerCancel();
        reset();
      }}
      onContextMenu={hold.onContextMenu}
      onClickCapture={(e) => {
        if (!swiped.current) return;
        swiped.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {action && (
        <div
          aria-hidden
          className={cn(
            "absolute inset-0 flex items-center gap-2 px-5 text-sm font-semibold transition-colors",
            side === "left" ? "justify-end" : "justify-start",
            action.danger ? (armed ? "bg-destructive text-white dark:text-black" : "bg-destructive/15 text-destructive") : armed ? "bg-primary text-primary-foreground" : "bg-primary/15 text-primary",
          )}
        >
          <action.icon className={cn("size-5 transition-transform", armed && "scale-125")} />
          {action.label}
        </div>
      )}
      <div ref={body} className="touch-row relative bg-(--row-bg,var(--background))">
        {children}
      </div>
    </div>
  );
}
