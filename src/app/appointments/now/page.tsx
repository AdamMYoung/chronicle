import { Suspense } from "react";
import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import { InTheRoom } from "@/features/appointments/in-the-room";

export const metadata: Metadata = { title: "In the room", ...PRIVATE_PAGE };

export default function Page() {
  return (
    <Suspense>
      <InTheRoom />
    </Suspense>
  );
}
