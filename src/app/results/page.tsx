import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import { ResultsView } from "@/features/results/results-view";

export const metadata: Metadata = { title: "Test results", ...PRIVATE_PAGE };

export default function Page() {
  return <ResultsView />;
}
