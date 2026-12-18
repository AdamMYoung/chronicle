import type { Metadata } from "next";
import { ConditionsBrowser } from "./conditions-browser";

export const metadata: Metadata = {
  title: "Conditions",
  description: "Plain-English guides to chronic conditions that are often slow to diagnose, each linked to the NHS page it's based on.",
};

export default function ConditionsPage() {
  return <ConditionsBrowser />;
}
