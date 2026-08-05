import { notFound, redirect } from "next/navigation";
import { ListingForm } from "@/components/listings/listing-form";
import { tryCreateClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/env";
import type { Listing, ListingImage } from "@/lib/types";

export const metadata = { title: "Edit listing" };

export default async function EditListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;

  if (!hasSupabaseEnv()) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-[var(--muted-foreground)]">
          Configure Supabase to edit listings.
        </p>
      </div>
    );
  }

  const supabase = await tryCreateClient();
  if (!supabase) redirect("/login");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/listings/${id}/edit`);

  const { data: listing } = await supabase
    .from("listings")
    .select("*")
    .eq("id", id)
    .eq("owner_id", user.id)
    .single();

  if (!listing) notFound();

  const { data: images } = await supabase
    .from("listing_images")
    .select("id, storage_path, sort_order")
    .eq("listing_id", id)
    .order("sort_order");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl">
        Edit listing
      </h1>
      {sp.created && (
        <p className="mt-2 text-sm text-emerald-700">
          Listing created — add photos below, then set status to Active.
        </p>
      )}
      <div className="mt-8">
        <ListingForm
          listing={listing as Listing}
          existingImages={(images as ListingImage[]) ?? []}
        />
      </div>
    </div>
  );
}
