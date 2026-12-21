import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata: Metadata = { title: "Say or type what to log", ...PRIVATE_PAGE };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
