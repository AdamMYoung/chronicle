"use client";

import { useRouter } from "next/navigation";
import { SetupFlow } from "./setup-flow";

/** The same questions again, for when what someone needs has changed. */
export function SetupPage() {
  const router = useRouter();
  return <SetupFlow onDone={() => router.push("/")} />;
}
