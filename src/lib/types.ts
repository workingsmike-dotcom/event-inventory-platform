export type ListingType = "rent" | "sale" | "both";
export type ListingStatus = "draft" | "active" | "inactive" | "sold";
export type BookingStatus =
  | "pending_payment"
  | "paid"
  | "cancelled"
  | "completed";
export type PurchaseStatus =
  | "pending_payment"
  | "paid"
  | "cancelled"
  | "refunded";

export interface Profile {
  id: string;
  display_name: string;
  phone: string | null;
  city: string;
  state: string;
  stripe_connect_account_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Listing {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  category: string;
  city: string;
  state: string;
  zip: string | null;
  quantity: number;
  listing_type: ListingType;
  rental_price_per_day_cents: number | null;
  rental_deposit_cents: number | null;
  sale_price_cents: number | null;
  min_rental_days: number;
  max_rental_days: number;
  status: ListingStatus;
  pickup_notes: string;
  delivery_notes: string;
  created_at: string;
  updated_at: string;
}

export interface ListingImage {
  id: string;
  listing_id: string;
  storage_path: string;
  sort_order: number;
  created_at: string;
}

export interface ListingWithImages extends Listing {
  listing_images: ListingImage[];
  profiles?: Pick<Profile, "display_name" | "city" | "state"> | null;
}

export interface AvailabilityBlock {
  id: string;
  listing_id: string;
  start_date: string;
  end_date: string;
  booking_id: string | null;
  created_at: string;
}

export interface Booking {
  id: string;
  listing_id: string;
  renter_id: string;
  start_date: string;
  end_date: string;
  rental_amount_cents: number;
  deposit_cents: number;
  status: BookingStatus;
  stripe_checkout_session_id: string | null;
  created_at: string;
  updated_at: string;
  listings?: Pick<Listing, "title" | "city" | "state" | "owner_id"> | null;
}

export interface Purchase {
  id: string;
  listing_id: string;
  buyer_id: string;
  amount_cents: number;
  status: PurchaseStatus;
  stripe_checkout_session_id: string | null;
  created_at: string;
  updated_at: string;
  listings?: Pick<Listing, "title" | "city" | "state" | "owner_id"> | null;
}

export interface ListingFormValues {
  title: string;
  description: string;
  category: string;
  city: string;
  state: string;
  zip: string;
  quantity: number;
  listing_type: ListingType;
  rental_price_per_day: string;
  rental_deposit: string;
  sale_price: string;
  min_rental_days: number;
  max_rental_days: number;
  status: ListingStatus;
  pickup_notes: string;
  delivery_notes: string;
}
