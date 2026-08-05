-- Event Inventory Platform — initial schema
-- Run via Supabase SQL editor or `supabase db push`

-- Extensions
create extension if not exists "pgcrypto";

-- Enums
create type public.listing_type as enum ('rent', 'sale', 'both');
create type public.listing_status as enum ('draft', 'active', 'inactive', 'sold');
create type public.booking_status as enum ('pending_payment', 'paid', 'cancelled', 'completed');
create type public.purchase_status as enum ('pending_payment', 'paid', 'cancelled', 'refunded');

-- Profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  phone text,
  city text not null default '',
  state text not null default '',
  stripe_connect_account_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Listings
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null,
  city text not null,
  state text not null,
  zip text,
  quantity integer not null default 1 check (quantity > 0),
  listing_type public.listing_type not null default 'rent',
  rental_price_per_day_cents integer check (rental_price_per_day_cents is null or rental_price_per_day_cents >= 0),
  rental_deposit_cents integer check (rental_deposit_cents is null or rental_deposit_cents >= 0),
  sale_price_cents integer check (sale_price_cents is null or sale_price_cents >= 0),
  min_rental_days integer not null default 1 check (min_rental_days >= 1),
  max_rental_days integer not null default 14 check (max_rental_days >= 1),
  status public.listing_status not null default 'draft',
  pickup_notes text not null default '',
  delivery_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint listings_rental_prices_when_rent check (
    listing_type = 'sale'
    or (rental_price_per_day_cents is not null and rental_deposit_cents is not null)
  ),
  constraint listings_sale_price_when_sale check (
    listing_type = 'rent' or sale_price_cents is not null
  ),
  constraint listings_min_max_days check (min_rental_days <= max_rental_days)
);

create index listings_status_idx on public.listings (status);
create index listings_category_idx on public.listings (category);
create index listings_city_state_idx on public.listings (city, state);
create index listings_owner_id_idx on public.listings (owner_id);

-- Listing images
create table public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  storage_path text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index listing_images_listing_id_idx on public.listing_images (listing_id);

-- Bookings
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete restrict,
  renter_id uuid not null references public.profiles (id) on delete restrict,
  start_date date not null,
  end_date date not null,
  rental_amount_cents integer not null check (rental_amount_cents >= 0),
  deposit_cents integer not null default 0 check (deposit_cents >= 0),
  status public.booking_status not null default 'pending_payment',
  stripe_checkout_session_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_dates_valid check (end_date >= start_date)
);

create index bookings_listing_id_idx on public.bookings (listing_id);
create index bookings_renter_id_idx on public.bookings (renter_id);
create unique index bookings_stripe_session_uidx
  on public.bookings (stripe_checkout_session_id)
  where stripe_checkout_session_id is not null;

-- Availability blocks (prevent double-booking)
create table public.availability_blocks (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  booking_id uuid references public.bookings (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint availability_blocks_dates_valid check (end_date >= start_date)
);

create index availability_blocks_listing_dates_idx
  on public.availability_blocks (listing_id, start_date, end_date);

-- Purchases
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete restrict,
  buyer_id uuid not null references public.profiles (id) on delete restrict,
  amount_cents integer not null check (amount_cents >= 0),
  status public.purchase_status not null default 'pending_payment',
  stripe_checkout_session_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index purchases_listing_id_idx on public.purchases (listing_id);
create index purchases_buyer_id_idx on public.purchases (buyer_id);
create unique index purchases_stripe_session_uidx
  on public.purchases (stripe_checkout_session_id)
  where stripe_checkout_session_id is not null;

-- Updated_at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger listings_set_updated_at
  before update on public.listings
  for each row execute function public.set_updated_at();

create trigger bookings_set_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

create trigger purchases_set_updated_at
  before update on public.purchases
  for each row execute function public.set_updated_at();

-- Profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, city, state)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1), 'User'),
    coalesce(new.raw_user_meta_data->>'city', ''),
    coalesce(new.raw_user_meta_data->>'state', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Overlap helper: true if date ranges [a_start, a_end] and [b_start, b_end] overlap (inclusive)
create or replace function public.dates_overlap(
  a_start date,
  a_end date,
  b_start date,
  b_end date
)
returns boolean
language sql
immutable
as $$
  select a_start <= b_end and b_start <= a_end;
$$;

-- RLS
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.listing_images enable row level security;
alter table public.availability_blocks enable row level security;
alter table public.bookings enable row level security;
alter table public.purchases enable row level security;

-- Profiles policies
create policy "Profiles are viewable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Listings policies
create policy "Anyone can read active listings"
  on public.listings for select
  using (
    status = 'active'
    or auth.uid() = owner_id
  );

create policy "Owners can insert own listings"
  on public.listings for insert
  to authenticated
  with check (auth.uid() = owner_id);

create policy "Owners can update own listings"
  on public.listings for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Owners can delete own listings"
  on public.listings for delete
  to authenticated
  using (auth.uid() = owner_id);

-- Listing images: readable when listing is readable; owners manage
create policy "Listing images readable with listing"
  on public.listing_images for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and (l.status = 'active' or l.owner_id = auth.uid())
    )
  );

create policy "Owners manage listing images"
  on public.listing_images for insert
  to authenticated
  with check (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and l.owner_id = auth.uid()
    )
  );

create policy "Owners update listing images"
  on public.listing_images for update
  to authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and l.owner_id = auth.uid()
    )
  );

create policy "Owners delete listing images"
  on public.listing_images for delete
  to authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and l.owner_id = auth.uid()
    )
  );

-- Availability blocks: public read for active listings; writes via service role / owner
create policy "Availability blocks readable for active or owned listings"
  on public.availability_blocks for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and (l.status = 'active' or l.owner_id = auth.uid())
    )
  );

create policy "Owners can insert availability blocks"
  on public.availability_blocks for insert
  to authenticated
  with check (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and l.owner_id = auth.uid()
    )
  );

create policy "Owners can delete availability blocks"
  on public.availability_blocks for delete
  to authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and l.owner_id = auth.uid()
    )
  );

-- Bookings: parties can read; insert by renter (pending); payment updates via service role
create policy "Booking parties can read"
  on public.bookings for select
  to authenticated
  using (
    auth.uid() = renter_id
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.owner_id = auth.uid()
    )
  );

create policy "Renters can create pending bookings"
  on public.bookings for insert
  to authenticated
  with check (
    auth.uid() = renter_id
    and status = 'pending_payment'
  );

create policy "Renters can cancel own pending bookings"
  on public.bookings for update
  to authenticated
  using (auth.uid() = renter_id and status = 'pending_payment')
  with check (auth.uid() = renter_id and status in ('pending_payment', 'cancelled'));

-- Purchases: parties can read; insert by buyer; payment updates via service role
create policy "Purchase parties can read"
  on public.purchases for select
  to authenticated
  using (
    auth.uid() = buyer_id
    or exists (
      select 1 from public.listings l
      where l.id = listing_id and l.owner_id = auth.uid()
    )
  );

create policy "Buyers can create pending purchases"
  on public.purchases for insert
  to authenticated
  with check (
    auth.uid() = buyer_id
    and status = 'pending_payment'
  );

-- Storage bucket for listing images (run in dashboard or via API)
insert into storage.buckets (id, name, public)
values ('listing-images', 'listing-images', true)
on conflict (id) do nothing;

create policy "Public read listing images"
  on storage.objects for select
  using (bucket_id = 'listing-images');

create policy "Authenticated users upload listing images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Owners update own listing images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Owners delete own listing images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
