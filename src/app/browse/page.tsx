import { Suspense } from "react";
import { BrowseFilters } from "@/components/browse/browse-filters";
import { ListingCard } from "@/components/listings/listing-card";
import { MOCK_LISTINGS } from "@/lib/mock-data";
import { tryCreateClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";
import type { ListingWithImages } from "@/lib/types";

export const metadata = { title: "Browse" };

function filterMock(
  listings: ListingWithImages[],
  filters: {
    category?: string;
    city?: string;
    state?: string;
    type?: string;
  }
) {
  return listings.filter((l) => {
    if (filters.category && l.category !== filters.category) return false;
    if (
      filters.city &&
      !l.city.toLowerCase().includes(filters.city.toLowerCase())
    )
      return false;
    if (filters.state && l.state !== filters.state) return false;
    if (filters.type === "rent") {
      if (l.listing_type === "sale") return false;
    }
    if (filters.type === "sale") {
      if (l.listing_type === "rent") return false;
    }
    return true;
  });
}

async function getListings(filters: {
  category?: string;
  city?: string;
  state?: string;
  type?: string;
}): Promise<{ listings: ListingWithImages[]; usingMock: boolean }> {
  if (!hasSupabaseEnv()) {
    return {
      listings: filterMock(MOCK_LISTINGS, filters),
      usingMock: true,
    };
  }

  const supabase = await tryCreateClient();
  if (!supabase) {
    return {
      listings: filterMock(MOCK_LISTINGS, filters),
      usingMock: true,
    };
  }

  let query = supabase
    .from("listings")
    .select("*, listing_images(*), profiles(display_name, city, state)")
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (filters.category) query = query.eq("category", filters.category);
  if (filters.city) query = query.ilike("city", `%${filters.city}%`);
  if (filters.state) query = query.eq("state", filters.state);
  if (filters.type === "rent") {
    query = query.in("listing_type", ["rent", "both"]);
  } else if (filters.type === "sale") {
    query = query.in("listing_type", ["sale", "both"]);
  }

  const { data, error } = await query;
  if (error) {
    return {
      listings: filterMock(MOCK_LISTINGS, filters),
      usingMock: true,
    };
  }
  if (!data?.length) {
    // Empty DB — still show mocks so the UI is demoable without seed data
    return {
      listings: filterMock(MOCK_LISTINGS, filters),
      usingMock: true,
    };
  }
  return { listings: data as ListingWithImages[], usingMock: false };
}

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    city?: string;
    state?: string;
    type?: string;
  }>;
}) {
  const params = await searchParams;
  const { listings, usingMock } = await getListings(params);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--foreground)] sm:text-4xl">
        Browse inventory
      </h1>
      <p className="mt-2 text-[var(--muted-foreground)]">
        Filter by category and location. Logistics are arranged via listing
        notes.
      </p>

      <div className="mt-8">
        <Suspense fallback={<div className="h-24 animate-pulse rounded-lg bg-[var(--muted)]" />}>
          <BrowseFilters />
        </Suspense>
      </div>

      {usingMock && (
        <p className="mt-4 text-sm text-amber-800">
          Demo mode: sample listings shown when Supabase is unset or empty.
        </p>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {listings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} />
        ))}
      </div>

      {listings.length === 0 && (
        <p className="mt-12 text-center text-[var(--muted-foreground)]">
          No listings match those filters.
        </p>
      )}
    </div>
  );
}
