import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Payment successful" };

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; type?: string }>;
}) {
  const sp = await searchParams;
  const isRental = sp.type === "rental";

  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--primary)]">
        Payment received
      </h1>
      <p className="mt-3 text-[var(--muted-foreground)]">
        {isRental
          ? "Your rental is confirmed once the webhook marks the booking paid. Coordinate pickup using the listing notes."
          : "Your purchase is confirmed once the webhook marks it paid. Coordinate pickup using the listing notes."}
      </p>
      {sp.session_id && (
        <p className="mt-2 break-all text-xs text-[var(--muted-foreground)]">
          Session: {sp.session_id}
        </p>
      )}
      <div className="mt-8 flex justify-center gap-3">
        <Button asChild>
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/browse">Keep browsing</Link>
        </Button>
      </div>
    </div>
  );
}
