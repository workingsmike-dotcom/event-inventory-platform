"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORIES, US_STATES } from "@/lib/categories";
import { centsToDollarsInput, dollarsToCents } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Listing, ListingFormValues, ListingType, ListingStatus } from "@/lib/types";
import { ImageUpload } from "@/components/listings/image-upload";

const emptyValues: ListingFormValues = {
  title: "",
  description: "",
  category: "plates",
  city: "",
  state: "GA",
  zip: "",
  quantity: 1,
  listing_type: "rent",
  rental_price_per_day: "",
  rental_deposit: "",
  sale_price: "",
  min_rental_days: 1,
  max_rental_days: 14,
  status: "active",
  pickup_notes: "",
  delivery_notes: "",
};

function fromListing(listing: Listing): ListingFormValues {
  return {
    title: listing.title,
    description: listing.description,
    category: listing.category,
    city: listing.city,
    state: listing.state,
    zip: listing.zip ?? "",
    quantity: listing.quantity,
    listing_type: listing.listing_type,
    rental_price_per_day: centsToDollarsInput(listing.rental_price_per_day_cents),
    rental_deposit: centsToDollarsInput(listing.rental_deposit_cents),
    sale_price: centsToDollarsInput(listing.sale_price_cents),
    min_rental_days: listing.min_rental_days,
    max_rental_days: listing.max_rental_days,
    status: listing.status,
    pickup_notes: listing.pickup_notes,
    delivery_notes: listing.delivery_notes,
  };
}

export function ListingForm({
  listing,
  existingImages = [],
}: {
  listing?: Listing;
  existingImages?: { id: string; storage_path: string; sort_order: number }[];
}) {
  const router = useRouter();
  const [values, setValues] = useState<ListingFormValues>(
    listing ? fromListing(listing) : emptyValues
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [listingId, setListingId] = useState(listing?.id);
  const isEdit = Boolean(listing);

  function set<K extends keyof ListingFormValues>(
    key: K,
    value: ListingFormValues[K]
  ) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login?next=/listings/new");
        return;
      }

      const type = values.listing_type;
      const needsRent = type === "rent" || type === "both";
      const needsSale = type === "sale" || type === "both";

      if (needsRent && !values.rental_price_per_day) {
        throw new Error("Rental price per day is required.");
      }
      if (needsSale && !values.sale_price) {
        throw new Error("Sale price is required.");
      }

      const payload = {
        title: values.title.trim(),
        description: values.description.trim(),
        category: values.category,
        city: values.city.trim(),
        state: values.state,
        zip: values.zip.trim() || null,
        quantity: Number(values.quantity) || 1,
        listing_type: values.listing_type,
        rental_price_per_day_cents: needsRent
          ? dollarsToCents(values.rental_price_per_day)
          : null,
        rental_deposit_cents: needsRent
          ? dollarsToCents(values.rental_deposit || "0")
          : null,
        sale_price_cents: needsSale
          ? dollarsToCents(values.sale_price)
          : null,
        min_rental_days: Number(values.min_rental_days) || 1,
        max_rental_days: Number(values.max_rental_days) || 14,
        status: values.status,
        pickup_notes: values.pickup_notes.trim(),
        delivery_notes: values.delivery_notes.trim(),
      };

      if (isEdit && listing) {
        const { error: updErr } = await supabase
          .from("listings")
          .update(payload)
          .eq("id", listing.id)
          .eq("owner_id", user.id);
        if (updErr) throw updErr;
        setListingId(listing.id);
        router.push(`/listings/${listing.id}`);
        router.refresh();
      } else {
        const { data, error: insErr } = await supabase
          .from("listings")
          .insert({ ...payload, owner_id: user.id })
          .select("id")
          .single();
        if (insErr) throw insErr;
        setListingId(data.id);
        router.push(`/listings/${data.id}/edit?created=1`);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save listing.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            required
            value={values.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Gold charger plates — set of 24"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            required
            rows={4}
            value={values.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Category</Label>
          <Select
            value={values.category}
            onValueChange={(v) => set("category", v)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Listing type</Label>
          <Select
            value={values.listing_type}
            onValueChange={(v) => set("listing_type", v as ListingType)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rent">Rent only</SelectItem>
              <SelectItem value="sale">Sale only</SelectItem>
              <SelectItem value="both">Rent & sale</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="city">City</Label>
          <Input
            id="city"
            required
            value={values.city}
            onChange={(e) => set("city", e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>State</Label>
            <Select
              value={values.state}
              onValueChange={(v) => set("state", v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {US_STATES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="zip">ZIP</Label>
            <Input
              id="zip"
              value={values.zip}
              onChange={(e) => set("zip", e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="quantity">Quantity</Label>
          <Input
            id="quantity"
            type="number"
            min={1}
            required
            value={values.quantity}
            onChange={(e) => set("quantity", Number(e.target.value))}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select
            value={values.status}
            onValueChange={(v) => set("status", v as ListingStatus)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {(values.listing_type === "rent" || values.listing_type === "both") && (
        <fieldset className="space-y-4 rounded-lg border border-[var(--border)] p-4">
          <legend className="px-1 text-sm font-semibold">Rental pricing</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rental_price">Price per day ($)</Label>
              <Input
                id="rental_price"
                type="number"
                min={0}
                step="0.01"
                required
                value={values.rental_price_per_day}
                onChange={(e) => set("rental_price_per_day", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deposit">Security deposit ($)</Label>
              <Input
                id="deposit"
                type="number"
                min={0}
                step="0.01"
                value={values.rental_deposit}
                onChange={(e) => set("rental_deposit", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="min_days">Min rental days</Label>
              <Input
                id="min_days"
                type="number"
                min={1}
                value={values.min_rental_days}
                onChange={(e) =>
                  set("min_rental_days", Number(e.target.value))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="max_days">Max rental days</Label>
              <Input
                id="max_days"
                type="number"
                min={1}
                value={values.max_rental_days}
                onChange={(e) =>
                  set("max_rental_days", Number(e.target.value))
                }
              />
            </div>
          </div>
        </fieldset>
      )}

      {(values.listing_type === "sale" || values.listing_type === "both") && (
        <fieldset className="space-y-4 rounded-lg border border-[var(--border)] p-4">
          <legend className="px-1 text-sm font-semibold">Sale pricing</legend>
          <div className="space-y-1.5 max-w-xs">
            <Label htmlFor="sale_price">Sale price ($)</Label>
            <Input
              id="sale_price"
              type="number"
              min={0}
              step="0.01"
              required
              value={values.sale_price}
              onChange={(e) => set("sale_price", e.target.value)}
            />
          </div>
        </fieldset>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="pickup">Pickup notes</Label>
          <Textarea
            id="pickup"
            rows={3}
            value={values.pickup_notes}
            onChange={(e) => set("pickup_notes", e.target.value)}
            placeholder="Hours, address hints, contact preference…"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="delivery">Delivery notes</Label>
          <Textarea
            id="delivery"
            rows={3}
            value={values.delivery_notes}
            onChange={(e) => set("delivery_notes", e.target.value)}
            placeholder="Delivery radius, fees, or “pickup only”…"
          />
        </div>
      </div>

      {(isEdit || listingId) && (
        <ImageUpload
          listingId={listingId || listing!.id}
          existingImages={existingImages}
        />
      )}

      {!isEdit && !listingId && (
        <p className="text-sm text-[var(--muted-foreground)]">
          Save the listing first, then you can upload images on the edit page.
        </p>
      )}

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : isEdit ? "Update listing" : "Create listing"}
        </Button>
        {listing && (
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(`/listings/${listing.id}`)}
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
