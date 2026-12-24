import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ConditionsBrowser } from "@/features/learn/conditions-browser";

export const metadata: Metadata = pageMetadata({
  title: "Conditions",
  description: "Plain-English guides to chronic conditions that are often slow to diagnose, each linked to the NHS page it's based on.",
  path: "/conditions/",
});

export default function ConditionsPage() {
  return <ConditionsBrowser />;
}
