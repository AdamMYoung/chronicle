"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { readUrlParams } from "@/lib/url-params";

/** Whether the last move was back or forward, when the browser puts the scroll back itself. */
let popped = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => (popped = true));
  window.addEventListener("click", () => (popped = false), true);
}

/** The values after the # in the address. Null until read in the browser. Needs a Suspense boundary. */
export function useUrlParams() {
  // Not read for its value: it changes on every move the router makes, so the address is read again.
  const move = useSearchParams();
  const [query, setQuery] = useState<string | null>(null);
  const first = useRef(true);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const read = () => {
      const { pathname, search, hash } = window.location;
      const { params, cleaned } = readUrlParams(pathname, search, hash);
      // After a moment, so the router is watching and keeps the new address.
      if (cleaned) timer = setTimeout(() => window.history.replaceState(null, "", cleaned));
      // The router doesn't go to the top by itself when the address has a #.
      if (first.current && params.size && !popped) window.scrollTo(0, 0);
      first.current = false;
      setQuery(params.toString());
    };
    read();
    window.addEventListener("hashchange", read);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", read);
    };
  }, [move]);

  return query === null ? null : new URLSearchParams(query);
}
