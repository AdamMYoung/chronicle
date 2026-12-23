import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";

// Shows someone's own diary, so there's nothing here for a search engine to list.
export const metadata: Metadata = { title: { default: "Log something", template: "%s · Chronicle" }, ...PRIVATE_PAGE };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
