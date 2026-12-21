import { Suspense } from "react";
import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import { CalendarClient } from "./calendar-client";

export const metadata: Metadata = { title: "Calendar", ...PRIVATE_PAGE };

export default function CalendarPage() {
  return (
    <Suspense>
      <CalendarClient />
    </Suspense>
  );
}
