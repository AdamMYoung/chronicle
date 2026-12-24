"use client";

import Link from "next/link";
import { useEntryCount, useSetting } from "@/hooks/use-data";
import { useNow } from "@/hooks/use-now";
import { SetupFlow } from "@/features/setup/setup-flow";
import { TodayView } from "@/features/today/today-view";

/** Today, or for someone new, a few questions first. */
export default function TodayPage() {
  const [welcomeDone, , loaded] = useSetting("welcomeDone");
  const count = useEntryCount();
  const now = useNow();
  const ready = loaded && count !== undefined;

  if (ready && !welcomeDone && count === 0)
    return (
      <SetupFlow
        onDone={() => window.scrollTo({ top: 0 })}
        intro={
          <p className="mb-6 text-muted-foreground">
            Chronicle is a free, private symptom diary that makes a clear report for your doctor. Used it before?{" "}
            <Link href="/settings/#sync" className="underline">
              Restore a backup
            </Link>
            .
          </p>
        }
      />
    );

  return (
    <>
      <div className="mb-5">
        <p className="min-h-5 text-sm text-muted-foreground">{now?.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">How are you today?</h1>
      </div>
      {ready && <TodayView />}
    </>
  );
}
