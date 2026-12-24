import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import { StoryView } from "@/features/story/story-view";

export const metadata: Metadata = { title: "My story so far", ...PRIVATE_PAGE };

export default function Page() {
  return <StoryView />;
}
