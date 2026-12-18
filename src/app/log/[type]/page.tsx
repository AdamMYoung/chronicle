import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { TRACKERS, getTracker } from "@/lib/trackers";
import { LogClient } from "./log-client";

export const dynamicParams = false;

export function generateStaticParams() {
  return TRACKERS.map((t) => ({ type: t.id }));
}

export async function generateMetadata({ params }: PageProps<"/log/[type]">): Promise<Metadata> {
  const { type } = await params;
  return { title: getTracker(type)?.name ?? "Log" };
}

export default async function LogTypePage({ params }: PageProps<"/log/[type]">) {
  const { type } = await params;
  const tracker = getTracker(type);
  if (!tracker) notFound();
  return (
    <Suspense>
      <LogClient type={tracker.id} />
    </Suspense>
  );
}
