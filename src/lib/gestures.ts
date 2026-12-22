/** The sums behind the touch gestures, kept apart from React so they can be tested. */

/** Touches that start this close to the side belong to the browser (swipe back). */
export const EDGE = 24;
/** How long to hold before it counts. */
export const HOLD_MS = 420;
/** A finger wobbles. Less than this isn't a move. */
export const SLOP = 10;

/** Which way a touch is going, once it is clear. Ties go to scrolling. */
export function axisOf(dx: number, dy: number): "x" | "y" | null {
  if (Math.abs(dx) > SLOP && Math.abs(dx) > Math.abs(dy) * 1.3) return "x";
  if (Math.abs(dy) > SLOP || Math.abs(dx) > SLOP) return "y";
  return null;
}

/** How far a row has to be swiped to act: a good third of it, but never a long reach. */
export const swipeDistance = (width: number) => Math.min(120, width * 0.34);

/** Has a page been swiped far enough, or flicked? -1 is back, 1 is on. */
export function pageTurn(dx: number, ms: number, width: number): -1 | 0 | 1 {
  const flick = Math.abs(dx) > 30 && Math.abs(dx) / Math.max(1, ms) > 0.5;
  if (!flick && Math.abs(dx) < width * 0.25) return 0;
  return dx > 0 ? -1 : 1;
}

/** The step under a finger sliding along a scale. Past either end stays at the end. */
export function stepAt(x: number, left: number, width: number, min: number, max: number): number {
  const n = Math.floor(((x - left) / width) * (max - min + 1));
  return min + Math.min(max - min, Math.max(0, n));
}

export function moveTo<T>(list: T[], item: T, index: number): T[] {
  const rest = list.filter((x) => x !== item);
  rest.splice(index, 0, item);
  return rest;
}

/** A saved order, with anything it doesn't mention (a diary added since) left at the end. */
export function inOrder<T extends { id: string }>(items: T[], order: string[]): T[] {
  const at = (x: T) => (order.includes(x.id) ? order.indexOf(x.id) : order.length);
  return items.map((x, i) => ({ x, i })).sort((a, b) => at(a.x) - at(b.x) || a.i - b.i).map(({ x }) => x);
}

/** Put a new order of some items back into the full list, leaving the others (hidden diaries) where they were. */
export function mergeOrder(all: string[], shown: string[]): string[] {
  const next = [...shown];
  return all.map((id) => (shown.includes(id) ? next.shift()! : id));
}

/** A small buzz, on phones that allow it (iPhones don't let websites do this). */
export function buzz(ms = 10) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not allowed here */
  }
}
