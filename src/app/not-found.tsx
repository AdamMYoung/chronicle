import type { Metadata } from "next";
import Link from "next/link";
import { PRIVATE_PAGE } from "@/lib/seo";

export const metadata: Metadata = { title: "Page not found", alternates: { canonical: null }, ...PRIVATE_PAGE };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-muted-foreground">That page doesn&apos;t exist.</p>
      <Link href="/" className="mt-6 inline-block font-medium text-primary underline">
        Back to today
      </Link>
    </div>
  );
}
