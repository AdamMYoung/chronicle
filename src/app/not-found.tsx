import Link from "next/link";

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
