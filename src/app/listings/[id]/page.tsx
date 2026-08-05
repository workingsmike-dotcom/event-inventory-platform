import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { RentCheckoutForm } from "@/components/booking/rent-checkout-form";
import { BuyCheckoutForm } from "@/components/booking/buy-checkout-form";
import { categoryLabel } from "@/lib/categories";
import { formatCents } from "@/lib/format";
import { getMockListing } from "@/lib/mock-data";
import { hasSupabaseEnv } from "@/lib/env";
import { tryCreateClient } from "@/lib/supabase/server";
import type { ListingWithImages } from "@/lib/types";

function imageUrl(path: string) {
  if (path.startsWith("http")) return path;
  if (!hasSupabaseEnv()) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listing-images/${path}`;
}

async function getListing(
  id: string
): Promise<{
  listing: ListingWithImages;
  blocks: { start_date: string; end_date: string }[];
  userId: string | null;
  usingMock: boolean;
} | null> {
  if (id.startsWith("mock-") || !hasSupabaseEnv()) {
    const mock = getMockListing(id) || getMockListing("mock-1");
    if (!mock) return null;
    return { listing: mock, blocks: [], userId: null, usingMock: true };
  }

  const supabase = await tryCreateClient();
  if (!supabase) {
    const mock = getMockListing(id);
    if (!mock) return null;
    return { listing: mock, blocks: [], userId: null, usingMock: true };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("listings")
    .select("*, listing_images(*), profiles(display_name, city, state)")
    .eq("id", id)
    .single();

  if (error || !data) {
    const mock = getMockListing(id);
    if (mock) {
      return { listing: mock, blocks: [], userId: user?.id ?? null, usingMock: true };
    }
    return null;
  }

  const { data: blocks } = await supabase
    .from("availability_blocks")
    .select("start_date, end_date")
    .eq("listing_id", id);

  return {
    listing: data as ListingWithImages,
    blocks: blocks ?? [],
    userId: user?.id ?? null,
    usingMock: false,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getListing(id);
  return { title: result?.listing.title ?? "Listing" };
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getListing(id);
  if (!result) notFound();

  const { listing, blocks, userId, usingMock } = result;
  const images = (listing.listing_images ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order);
  const canRent =
    listing.listing_type === "rent" || listing.listing_type === "both";
  const canSale =
    listing.listing_type === "sale" || listing.listing_type === "both";
  const isOwner = Boolean(userId && userId === listing.owner_id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {usingMock && (
        <p className="mb-4 text-sm text-amber-800">
          Demo listing — checkout requires configured Supabase + Stripe.
        </p>
      )}

      <div className="grid gap-10 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[var(--muted)]">
            {images[0] && imageUrl(images[0].storage_path) ? (
              <Image
                src={imageUrl(images[0].storage_path)!}
                alt={listing.title}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 1024px) 100vw, 60vw"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-[var(--hero-from)] to-[var(--hero-to)]">
                <span className="font-[family-name:var(--font-display)] text-6xl text-[var(--primary)]/25">
                  {listing.title.charAt(0)}
                </span>
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {images.slice(1, 5).map((img) => {
                const src = imageUrl(img.storage_path);
                if (!src) return null;
                return (
                  <div
                    key={img.id}
                    className="relative aspect-square overflow-hidden rounded-md bg-[var(--muted)]"
                  >
                    <Image
                      src={src}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="120px"
                    />
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <div className="flex flex-wrap gap-2">
              {canRent && <Badge variant="rent">For rent</Badge>}
              {canSale && <Badge variant="sale">For sale</Badge>}
              <Badge variant="muted">{categoryLabel(listing.category)}</Badge>
            </div>
            <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl sm:text-4xl">
              {listing.title}
            </h1>
            <p className="mt-2 flex items-center gap-1 text-[var(--muted-foreground)]">
              <MapPin className="h-4 w-4" />
              {listing.city}, {listing.state}
              {listing.zip ? ` ${listing.zip}` : ""}
              {listing.profiles?.display_name
                ? ` · ${listing.profiles.display_name}`
                : ""}
            </p>
            <p className="mt-6 whitespace-pre-wrap text-[var(--foreground)]/90">
              {listing.description}
            </p>

            <Separator className="my-6" />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h2 className="font-semibold">Pickup</h2>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  {listing.pickup_notes || "Contact host to arrange pickup."}
                </p>
              </div>
              <div>
                <h2 className="font-semibold">Delivery</h2>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  {listing.delivery_notes || "Pickup only unless noted."}
                </p>
              </div>
            </div>

            <p className="mt-4 text-sm text-[var(--muted-foreground)]">
              Quantity available: {listing.quantity}
              {canRent &&
                ` · Rent ${listing.min_rental_days}–${listing.max_rental_days} days`}
            </p>

            {isOwner && (
              <Button asChild variant="outline" className="mt-6">
                <Link href={`/listings/${listing.id}/edit`}>Edit listing</Link>
              </Button>
            )}
          </div>
        </div>

        <aside className="space-y-6 lg:col-span-2">
          {canRent && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
              <h2 className="font-semibold">Rent this item</h2>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                From {formatCents(listing.rental_price_per_day_cents)}/day
                {listing.rental_deposit_cents
                  ? ` · ${formatCents(listing.rental_deposit_cents)} deposit`
                  : ""}
              </p>
              <div className="mt-4">
                <RentCheckoutForm
                  listing={listing}
                  blockedRanges={blocks}
                  isOwner={isOwner}
                  isLoggedIn={Boolean(userId)}
                />
              </div>
            </div>
          )}

          {canSale && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
              <h2 className="font-semibold">Buy now</h2>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                Outright purchase — listing marked sold after payment.
              </p>
              <div className="mt-4">
                <BuyCheckoutForm
                  listing={listing}
                  isOwner={isOwner}
                  isLoggedIn={Boolean(userId)}
                />
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
