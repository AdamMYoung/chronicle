import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import { PlansView } from "@/features/plans/plans-view";

export const metadata: Metadata = { title: "Diary plans", ...PRIVATE_PAGE };

export default function Page() {
  return <PlansView />;
}
