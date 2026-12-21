import type { Metadata } from "next";
import { SITE_NAME } from "./site";

/**
 * Page metadata with matching Open Graph and Twitter tags. A page's own
 * `openGraph` replaces the layout's rather than merging, so the image and site
 * name are repeated here once instead of on every page.
 */
/** Search results cut descriptions at about 160 characters, so end on a whole word. */
export function shorten(text: string | undefined, max = 160) {
  if (!text || text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

export function pageMetadata({ title, description: full, path, type = "website" }: { title: string; description?: string; path: string; type?: "website" | "article" }): Metadata {
  const description = shorten(full);
  const images = [{ url: "/og.png", width: 1200, height: 630, alt: "Chronicle: a free, private symptom diary" }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type, siteName: SITE_NAME, locale: "en_GB", title: `${title} · ${SITE_NAME}`, description, url: path, images },
    twitter: { card: "summary_large_image", title: `${title} · ${SITE_NAME}`, description, images: ["/og.png"] },
  };
}

/** Screens that only make sense with someone's own data: keep them out of search results. */
export const PRIVATE_PAGE: Pick<Metadata, "robots"> = { robots: { index: false, follow: false } };
