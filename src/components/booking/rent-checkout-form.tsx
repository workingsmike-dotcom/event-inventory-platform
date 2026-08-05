"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { formatCents, inclusiveDays } from "@/lib/format";
import type { Listing } from "@/lib/types";

export function RentCheckoutForm({
  listing,
  blockedRanges,
  isOwner,
  isLoggedIn,
}: {
  listing: Listing;
  blockedRanges: { start_date: string; end_date: string }[];
  isOwner: boolean;
  isLoggedIn: boolean;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const days = useMemo(() => {
    if (!start || !end) return 0;
    return inclusiveDays(start, end);
  }, [start, end]);

  const rentalTotal =
    days > 0 && listing.rental_price_per_day_cents
      ? days * listing.rental_price_per_day_cents
      : 0;
  const deposit = listing.rental_deposit_cents ?? 0;

  async function checkout() {
    setError(null);
    if (!accepted) {
      setError("Please accept the Terms & liability waiver.");
      return;
    }
    if (!start || !end) {
      setError("Select start and end dates.");
      return;
    }
    if (days < listing.min_rental_days || days > listing.max_rental_days) {
      setError(
        `Rental must be between ${listing.min_rental_days} and ${listing.max_rental_days} days.`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/checkout/rental", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: listing.id,
          startDate: start,
          endDate: end,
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
        This is your listing — open the dashboard to manage it.
      </p>
    );
  }

  if (!isLoggedIn) {
    return (
      <Button asChild className="w-full">
        <Link href={`/login?next=/listings/${listing.id}`}>
          Log in to rent
        </Link>
      </Button>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="start">Start date</Label>
          <Input
            id="start"
            type="date"
            min={today}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="end">End date</Label>
          <Input
            id="end"
            type="date"
            min={start || today}
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </div>
      </div>

      {blockedRanges.length > 0 && (
        <p className="text-xs text-[var(--muted-foreground)]">
          Unavailable:{" "}
          {blockedRanges
            .map((b) => `${b.start_date} → ${b.end_date}`)
            .join("; ")}
        </p>
      )}

      {days > 0 && (
        <div className="rounded-md bg-[var(--muted)] px-3 py-2 text-sm">
          <div className="flex justify-between">
            <span>
              {formatCents(listing.rental_price_per_day_cents)} × {days} day
              {days === 1 ? "" : "s"}
            </span>
            <span className="font-medium">{formatCents(rentalTotal)}</span>
          </div>
          <div className="mt-1 flex justify-between text-[var(--muted-foreground)]">
            <span>Refundable deposit</span>
            <span>{formatCents(deposit)}</span>
          </div>
          <div className="mt-2 flex justify-between border-t border-[var(--border)] pt-2 font-semibold">
            <span>Due today</span>
            <span>{formatCents(rentalTotal + deposit)}</span>
          </div>
        </div>
      )}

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
        onClick={checkout}
        disabled={loading || !accepted}
      >
        {loading ? "Redirecting…" : "Continue to payment"}
      </Button>
    </div>
  );
}
