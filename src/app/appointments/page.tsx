import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import { AppointmentsView } from "@/features/appointments/appointments-view";

export const metadata: Metadata = { title: "For my doctor", ...PRIVATE_PAGE };

export default function Page() {
  return <AppointmentsView />;
}
