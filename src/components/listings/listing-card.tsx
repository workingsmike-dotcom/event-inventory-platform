import Link from "next/link";
import Image from "next/image";
import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { categoryLabel } from "@/lib/categories";
import { formatCents } from "@/lib/format";
import type { ListingWithImages } from "@/lib/types";
import { hasSupabaseEnv } from "@/lib/env";

function imageUrl(path: string | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  if (!hasSupabaseEnv()) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return `${base}/storage/v1/object/public/listing-images/${path}`;
}

export function ListingCard({ listing }: { listing: ListingWithImages }) {
  const first = listing.listing_images
    ?.slice()
    .sort((a, b) => a.sort_order - b.sort_order)[0];
  const src = imageUrl(first?.storage_path);
  const canRent =
    listing.listing_type === "rent" || listing.listing_type === "both";
  const canSale =
    listing.listing_type === "sale" || listing.listing_type === "both";

  return (
    <Link
      href={`/listings/${listing.id}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent)]/40 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[var(--muted)]">
        {src ? (
          <Image
            src={src}
            alt={listing.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--hero-from)] to-[var(--hero-to)]">
            <span className="font-[family-name:var(--font-display)] text-3xl text-[var(--primary)]/30">
              {listing.title.charAt(0)}
            </span>
          </div>
        )}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {canRent && <Badge variant="rent">For rent</Badge>}
          {canSale && <Badge variant="sale">For sale</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
          {categoryLabel(listing.category)}
        </p>
        <h3 className="line-clamp-2 font-semibold leading-snug text-[var(--foreground)] group-hover:text-[var(--primary)]">
          {listing.title}
        </h3>
        <p className="flex items-center gap-1 text-sm text-[var(--muted-foreground)]">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          {listing.city}, {listing.state}
        </p>
        <div className="mt-auto flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-1 text-sm">
          {canRent && listing.rental_price_per_day_cents != null && (
            <span>
              <span className="font-semibold text-[var(--foreground)]">
                {formatCents(listing.rental_price_per_day_cents)}
              </span>
              <span className="text-[var(--muted-foreground)]">/day</span>
            </span>
          )}
          {canSale && listing.sale_price_cents != null && (
            <span>
              <span className="font-semibold text-[var(--foreground)]">
                {formatCents(listing.sale_price_cents)}
              </span>
              <span className="text-[var(--muted-foreground)]"> buy</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
