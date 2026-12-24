import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import { SetupPage } from "@/features/setup/setup-page";

export const metadata: Metadata = { title: "Set up my diaries", ...PRIVATE_PAGE };

export default function Page() {
  return <SetupPage />;
}
