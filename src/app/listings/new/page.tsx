import { ListingForm } from "@/components/listings/listing-form";
import { hasSupabaseEnv } from "@/lib/env";

export const metadata = { title: "New listing" };

export default function NewListingPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl">
        List an item
      </h1>
      <p className="mt-2 text-[var(--muted-foreground)]">
        Offer underused event inventory for rent, sale, or both. Complete{" "}
        <a href="/account/payouts" className="underline">
          payouts setup
        </a>{" "}
        before buyers can check out.
      </p>
      {!hasSupabaseEnv() && (
        <p className="mt-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Supabase is not configured — listing create requires env vars from
          .env.local.example.
        </p>
      )}
      <div className="mt-8">
        <ListingForm />
      </div>
    </div>
  );
}
