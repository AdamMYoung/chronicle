import type { MetadataRoute } from "next";
import { CONDITIONS } from "@/features/learn/conditions";
import { GUIDES } from "@/features/learn/guides";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** Only pages worth finding in a search: the home page, conditions, guides and the legal pages. */
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({ url: `${SITE_URL}${path}`, changeFrequency: "monthly", priority });
  return [
    page("/", 1),
    page("/conditions/", 0.8),
    ...CONDITIONS.map((c) => page(`/conditions/${c.slug}/`, 0.7)),
    page("/guides/", 0.8),
    ...GUIDES.map((g) => page(`/guides/${g.slug}/`, 0.7)),
    page("/privacy/", 0.3),
    page("/terms/", 0.3),
  ];
}
