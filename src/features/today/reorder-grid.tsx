"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { HOLD_MS, SLOP, buzz, moveTo } from "@/lib/gestures";
import { cn } from "@/lib/utils";

/**
 * A grid to rearrange: hold an item, then drag it. The page order only changes
 * on letting go; while dragging, CSS `order` moves things, so the touch is
 * never lost by its element moving. Settings has buttons that do the same.
 */
export function ReorderGrid({ ids, onReorder, render, className }: { ids: string[]; onReorder: (ids: string[]) => void; render: (id: string) => React.ReactNode; className?: string }) {
  const grid = useRef<HTMLDivElement>(null);
  const items = useRef(new Map<string, HTMLDivElement>());
  const spots = useRef(new Map<string, { x: number; y: number }>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const drag = useRef<{ id: string; order: string[]; startX: number; startY: number; x: number; y: number; left: number; top: number } | null>(null);
  const suppress = useRef(false);
  const [order, setOrder] = useState<string[] | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const list = order ?? ids;

  const follow = () => {
    const d = drag.current;
    const el = d && items.current.get(d.id);
    if (!d || !el) return;
    el.style.transform = `translate(${d.x - d.startX + d.left - el.offsetLeft}px, ${d.y - d.startY + d.top - el.offsetTop}px) scale(1.06)`;
  };

  // Slide everything else from where it was to where it is now.
  useLayoutEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const [id, el] of items.current) {
      const was = spots.current.get(id);
      const now = { x: el.offsetLeft, y: el.offsetTop };
      if (was && id !== drag.current?.id && drag.current && !still && (was.x !== now.x || was.y !== now.y)) {
        el.animate([{ transform: `translate(${was.x - now.x}px, ${was.y - now.y}px)` }, { transform: "none" }], { duration: 180, easing: "ease-out" });
      }
      spots.current.set(id, now);
    }
    follow();
  });

  // Once something is picked up, the finger moves it and not the page. React's own touch listeners can't stop scrolling.
  useEffect(() => {
    const el = grid.current;
    const block = (e: TouchEvent) => {
      if (drag.current && e.cancelable) e.preventDefault();
    };
    el?.addEventListener("touchmove", block, { passive: false });
    return () => {
      el?.removeEventListener("touchmove", block);
      clearTimeout(timer.current);
    };
  }, []);

  const press = (id: string, e: React.PointerEvent) => {
    suppress.current = false;
    if (!e.isPrimary || e.button !== 0) return;
    const from = { x: e.clientX, y: e.clientY };
    const pointer = e.pointerId;

    const move = (m: PointerEvent) => {
      if (m.pointerId !== pointer) return;
      const d = drag.current;
      if (!d) {
        if (Math.hypot(m.clientX - from.x, m.clientY - from.y) > SLOP) end(false);
        return;
      }
      d.x = m.clientX;
      d.y = m.clientY + window.scrollY;
      follow();
      const box = grid.current!.getBoundingClientRect();
      const [px, py] = [m.clientX - box.left, m.clientY - box.top];
      let best = -1;
      let near = Infinity;
      d.order.forEach((other, i) => {
        const o = items.current.get(other);
        if (!o) return;
        const far = Math.hypot(o.offsetLeft + o.offsetWidth / 2 - px, o.offsetTop + o.offsetHeight / 2 - py);
        if (far < near) [near, best] = [far, i];
      });
      if (best >= 0 && d.order[best] !== d.id) {
        d.order = moveTo(d.order, d.id, best);
        buzz(6);
        setOrder(d.order);
      }
    };
    const end = (keep: boolean) => {
      clearTimeout(timer.current);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      const d = drag.current;
      if (!d) return;
      const el = items.current.get(d.id);
      if (el) {
        el.style.transition = "transform 180ms ease-out";
        el.style.transform = "";
        setTimeout(() => (el.style.transition = ""), 200);
      }
      drag.current = null;
      setHeld(null);
      if (keep && d.order.join() !== ids.join()) onReorder(d.order);
      else setOrder(null);
    };
    const up = (m: PointerEvent) => m.pointerId === pointer && end(true);
    const cancel = (m: PointerEvent) => m.pointerId === pointer && end(false);

    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const el = items.current.get(id);
      if (!el) return;
      suppress.current = true;
      const y = from.y + window.scrollY;
      drag.current = { id, order: list, startX: from.x, startY: y, x: from.x, y, left: el.offsetLeft, top: el.offsetTop };
      buzz(15);
      setHeld(id);
      setOrder(list);
    }, HOLD_MS);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
  };

  // The saved order has arrived, so the temporary one can go.
  if (order && !held && order.join() === ids.join()) setOrder(null);

  return (
    <div ref={grid} className={cn("relative", className)}>
      {ids.map((id) => (
        <div
          key={id}
          ref={(el) => {
            if (el) items.current.set(id, el);
            else {
              items.current.delete(id);
              spots.current.delete(id);
            }
          }}
          style={{ order: list.indexOf(id) }}
          className={cn("touch-row grid rounded-2xl", held === id && "z-10 opacity-95 shadow-xl")}
          onPointerDown={(e) => press(id, e)}
          onDragStart={(e) => e.preventDefault()}
          onContextMenu={(e) => (drag.current || suppress.current) && e.preventDefault()}
          onClickCapture={(e) => {
            if (!suppress.current) return;
            suppress.current = false;
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          {render(id)}
        </div>
      ))}
    </div>
  );
}
