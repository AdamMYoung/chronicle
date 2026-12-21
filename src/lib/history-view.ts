/**
 * The History page's filter (which diaries are selected, and the search text)
 * lives in the address (?types=pain,headache&q=left) and is also remembered in
 * localStorage, so a reload, a shared link or coming back later all show the
 * same view. Pure helpers, so they can be tested without a browser.
 */
import { TRACKERS, type TrackerId } from "./trackers";

export const HISTORY_KEY = "chronicle.history-view";

export interface HistoryView {
  types: TrackerId[];
  query: string;
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KNOWN = new Set<string>(TRACKERS.map((t) => t.id));

function parseTypes(raw: string | null | undefined): TrackerId[] {
  return (raw ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter((t): t is TrackerId => KNOWN.has(t));
}

/** Read the view: from the query string if it has one, otherwise from storage. */
export function readHistoryView(search: string, store?: Store): HistoryView {
  const params = new URLSearchParams(search);
  if (params.has("types") || params.has("q")) {
    return { types: parseTypes(params.get("types")), query: params.get("q") ?? "" };
  }
  try {
    const saved = JSON.parse(store?.getItem(HISTORY_KEY) ?? "null");
    if (saved && typeof saved === "object") {
      return { types: parseTypes(Array.isArray(saved.types) ? saved.types.join(",") : ""), query: typeof saved.query === "string" ? saved.query : "" };
    }
  } catch {
    // A damaged saved value just means starting from "All".
  }
  return { types: [], query: "" };
}

/** Remember the view, and return the query string (with the leading "?", or "") to put in the address. */
export function writeHistoryView(view: HistoryView, store?: Store): string {
  const params = new URLSearchParams();
  if (view.types.length) params.set("types", view.types.join(","));
  if (view.query.trim()) params.set("q", view.query);
  try {
    if (view.types.length || view.query.trim()) store?.setItem(HISTORY_KEY, JSON.stringify(view));
    else store?.removeItem(HISTORY_KEY);
  } catch {
    // Storage can be blocked (private browsing). The address still carries the view.
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}
