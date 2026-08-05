import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCents } from "@/lib/format";
import { hasSupabaseEnv } from "@/lib/env";
import { tryCreateClient } from "@/lib/supabase/server";
import type { Booking, Listing, Purchase } from "@/lib/types";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  if (!hasSupabaseEnv()) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="font-[family-name:var(--font-display)] text-3xl">
          Dashboard
        </h1>
        <p className="mt-4 text-[var(--muted-foreground)]">
          Connect Supabase (see README) to manage listings, rentals, and
          purchases.
        </p>
      </div>
    );
  }

  const supabase = await tryCreateClient();
  if (!supabase) redirect("/login");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");

  const { data: listings } = await supabase
    .from("listings")
    .select("*")
    .eq("owner_id", user.id)
    .order("updated_at", { ascending: false });

  const { data: rentals } = await supabase
    .from("bookings")
    .select("*, listings(title, city, state, owner_id)")
    .eq("renter_id", user.id)
    .order("created_at", { ascending: false });

  const { data: purchases } = await supabase
    .from("purchases")
    .select("*, listings(title, city, state, owner_id)")
    .eq("buyer_id", user.id)
    .order("created_at", { ascending: false });

  // Also show bookings on my listings (as host)
  const listingIds = (listings ?? []).map((l) => l.id);
  let hostBookings: Booking[] = [];
  if (listingIds.length) {
    const { data } = await supabase
      .from("bookings")
      .select("*, listings(title, city, state, owner_id)")
      .in("listing_id", listingIds)
      .order("created_at", { ascending: false });
    hostBookings = (data as Booking[]) ?? [];
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-[family-name:var(--font-display)] text-3xl">
          Dashboard
        </h1>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/account/payouts">Payouts</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/listings/new">New listing</Link>
          </Button>
        </div>
      </div>

      <Tabs defaultValue="listings" className="mt-8">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="listings">My listings</TabsTrigger>
          <TabsTrigger value="rentals">My rentals</TabsTrigger>
          <TabsTrigger value="host">Incoming rentals</TabsTrigger>
          <TabsTrigger value="purchases">Purchases</TabsTrigger>
        </TabsList>

        <TabsContent value="listings">
          <ul className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            {(listings as Listing[] | null)?.length ? (
              (listings as Listing[]).map((l) => (
                <li
                  key={l.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <Link
                      href={`/listings/${l.id}`}
                      className="font-medium hover:underline"
                    >
                      {l.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap gap-2">
                      <Badge variant="muted">{l.status}</Badge>
                      <Badge variant="muted">{l.listing_type}</Badge>
                    </div>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/listings/${l.id}/edit`}>Edit</Link>
                  </Button>
                </li>
              ))
            ) : (
              <li className="p-6 text-sm text-[var(--muted-foreground)]">
                No listings yet.{" "}
                <Link href="/listings/new" className="underline">
                  Create one
                </Link>
                .
              </li>
            )}
          </ul>
        </TabsContent>

        <TabsContent value="rentals">
          <ul className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            {(rentals as Booking[] | null)?.length ? (
              (rentals as Booking[]).map((b) => (
                <li key={b.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/listings/${b.listing_id}`}
                      className="font-medium hover:underline"
                    >
                      {b.listings?.title ?? "Listing"}
                    </Link>
                    <Badge
                      variant={
                        b.status === "paid"
                          ? "success"
                          : b.status === "cancelled"
                            ? "muted"
                            : "warning"
                      }
                    >
                      {b.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    {b.start_date} → {b.end_date} ·{" "}
                    {formatCents(b.rental_amount_cents)} +{" "}
                    {formatCents(b.deposit_cents)} deposit
                  </p>
                </li>
              ))
            ) : (
              <li className="p-6 text-sm text-[var(--muted-foreground)]">
                No rentals yet.{" "}
                <Link href="/browse" className="underline">
                  Browse inventory
                </Link>
                .
              </li>
            )}
          </ul>
        </TabsContent>

        <TabsContent value="host">
          <ul className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            {hostBookings.length ? (
              hostBookings.map((b) => (
                <li key={b.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {b.listings?.title ?? "Listing"}
                    </span>
                    <Badge
                      variant={b.status === "paid" ? "success" : "warning"}
                    >
                      {b.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    {b.start_date} → {b.end_date} ·{" "}
                    {formatCents(b.rental_amount_cents)}
                  </p>
                </li>
              ))
            ) : (
              <li className="p-6 text-sm text-[var(--muted-foreground)]">
                No incoming rental bookings on your listings.
              </li>
            )}
          </ul>
        </TabsContent>

        <TabsContent value="purchases">
          <ul className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            {(purchases as Purchase[] | null)?.length ? (
              (purchases as Purchase[]).map((p) => (
                <li key={p.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/listings/${p.listing_id}`}
                      className="font-medium hover:underline"
                    >
                      {p.listings?.title ?? "Listing"}
                    </Link>
                    <Badge
                      variant={p.status === "paid" ? "success" : "warning"}
                    >
                      {p.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    {formatCents(p.amount_cents)}
                  </p>
                </li>
              ))
            ) : (
              <li className="p-6 text-sm text-[var(--muted-foreground)]">
                No purchases yet.
              </li>
            )}
          </ul>
        </TabsContent>
      </Tabs>
    </div>
  );
}
