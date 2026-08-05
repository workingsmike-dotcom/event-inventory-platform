import Link from "next/link";
import { ArrowRight, CalendarDays, Handshake, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/listings/listing-card";
import { MOCK_LISTINGS } from "@/lib/mock-data";
import { tryCreateClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";
import type { ListingWithImages } from "@/lib/types";

async function getFeatured(): Promise<{
  listings: ListingWithImages[];
  usingMock: boolean;
}> {
  if (!hasSupabaseEnv()) {
    return { listings: MOCK_LISTINGS.slice(0, 3), usingMock: true };
  }
  const supabase = await tryCreateClient();
  if (!supabase) {
    return { listings: MOCK_LISTINGS.slice(0, 3), usingMock: true };
  }
  const { data, error } = await supabase
    .from("listings")
    .select("*, listing_images(*), profiles(display_name, city, state)")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(6);

  if (error || !data?.length) {
    return { listings: MOCK_LISTINGS.slice(0, 3), usingMock: true };
  }
  return { listings: data as ListingWithImages[], usingMock: false };
}

export default async function HomePage() {
  const { listings, usingMock } = await getFeatured();

  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="hero-glow pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-[var(--accent)]/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%231e4d4a' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
          }}
        />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="animate-fade-up font-[family-name:var(--font-display)] text-4xl tracking-tight text-[var(--primary)] sm:text-5xl lg:text-6xl">
              EventShare
            </p>
            <h1 className="animate-fade-up-delay mt-4 max-w-xl text-2xl font-medium leading-snug text-[var(--foreground)] sm:text-3xl">
              Borrow the buffet gear. Skip buying a closet full of plates.
            </h1>
            <p className="animate-fade-up-delay-2 mt-4 max-w-md text-base text-[var(--muted-foreground)] sm:text-lg">
              List underused chargers, chafing dishes, and glassware — or rent
              and buy from hosts near your event.
            </p>
            <div className="animate-fade-up-delay-2 mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/browse">
                  Browse inventory
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/listings/new">List an item</Link>
              </Button>
            </div>
          </div>
          <div className="animate-fade-up-delay relative hidden min-h-[280px] lg:block">
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] opacity-90" />
            <div className="absolute inset-4 flex flex-col justify-end rounded-xl border border-white/20 bg-white/10 p-6 text-white backdrop-blur-sm">
              <p className="font-[family-name:var(--font-display)] text-3xl">
                Mode 1 · Rent
              </p>
              <p className="mt-2 text-white/85">
                Book by date range. Deposit held until return.
              </p>
              <p className="mt-6 font-[family-name:var(--font-display)] text-3xl">
                Mode 2 · Sale
              </p>
              <p className="mt-2 text-white/85">
                Buy outright when you want to keep the set.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--border)] bg-[var(--surface)]/60 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-[var(--foreground)] sm:text-3xl">
            How it works
          </h2>
          <p className="mt-2 max-w-xl text-[var(--muted-foreground)]">
            Catalog and payments on the platform. Pickup and delivery are
            arranged via notes on each listing.
          </p>
          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {[
              {
                icon: Handshake,
                title: "List or find",
                body: "Hosts list rentals and sales. Planners filter by category and city.",
              },
              {
                icon: CalendarDays,
                title: "Book or buy",
                body: "Pick dates for rentals or buy now. Stripe Checkout handles payment.",
              },
              {
                icon: ShieldCheck,
                title: "Meet & settle",
                body: "Follow pickup/delivery notes. Deposits are refunded manually after return.",
              },
            ].map((item) => (
              <div key={item.title} className="space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[var(--primary)] text-[var(--primary-foreground)]">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-sm text-[var(--muted-foreground)]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl">
                Nearby inventory
              </h2>
              {usingMock && (
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Showing sample listings — connect Supabase to load live data.
                </p>
              )}
            </div>
            <Button asChild variant="ghost">
              <Link href="/browse">
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
