import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Checkout cancelled" };

export default async function CheckoutCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ listing?: string }>;
}) {
  const sp = await searchParams;
  const listingHref = sp.listing
    ? `/listings/${sp.listing}`
    : "/browse";

  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl">
        Checkout cancelled
      </h1>
      <p className="mt-3 text-[var(--muted-foreground)]">
        No charge was made. You can return to the listing when you&apos;re
        ready.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Button asChild>
          <Link href={listingHref}>Back to listing</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/browse">Browse</Link>
        </Button>
      </div>
    </div>
  );
}
