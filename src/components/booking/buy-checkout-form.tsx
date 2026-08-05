"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { formatCents } from "@/lib/format";
import type { Listing } from "@/lib/types";

export function BuyCheckoutForm({
  listing,
  isOwner,
  isLoggedIn,
}: {
  listing: Listing;
  isOwner: boolean;
  isLoggedIn: boolean;
}) {
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function checkout() {
    setError(null);
    if (!accepted) {
      setError("Please accept the Terms & liability waiver.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/checkout/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: listing.id,
          acceptedTerms: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed.");
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL returned.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
      setLoading(false);
    }
  }

  if (isOwner) {
    return (
      <p className="text-sm text-[var(--muted-foreground)]">
        This is your listing.
      </p>
    );
  }

  if (!isLoggedIn) {
    return (
      <Button asChild className="w-full" variant="secondary">
        <Link href={`/login?next=/listings/${listing.id}`}>
          Log in to buy
        </Link>
      </Button>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-2xl font-semibold">
        {formatCents(listing.sale_price_cents)}
      </p>

      <label className="flex items-start gap-2 text-sm">
        <Checkbox
          checked={accepted}
          onCheckedChange={(v) => setAccepted(v === true)}
          className="mt-0.5"
        />
        <span>
          I agree to the{" "}
          <Link href="/terms" className="underline" target="_blank">
            Terms & liability waiver
          </Link>
          .
        </span>
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button
        className="w-full"
        variant="secondary"
        onClick={checkout}
        disabled={loading || !accepted}
      >
        {loading ? "Redirecting…" : "Buy now"}
      </Button>
    </div>
  );
}
