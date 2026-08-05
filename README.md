# EventShare — Event Inventory Platform

Peer-to-peer sharing of casual event inventory (plates, chafing dishes, chargers, glassware, and more).

**Mode 1 — Rent:** consumers list items; event planners book date ranges and pay via Stripe Checkout (rental + deposit).  
**Mode 2 — Sale:** consumers sell items outright via Stripe Checkout.

Logistics in v1 are **pickup/delivery notes on listings only** — the platform does not route deliveries.

## Stack

- **Next.js 15** (App Router) + TypeScript + Tailwind CSS + shadcn-style UI
- **Supabase** — Auth (email), Postgres, Storage (`listing-images` bucket)
- **Stripe Connect Express** for sellers + **Stripe Checkout** for rentals and sales
- **Deploy:** [Vercel](https://vercel.com)

## Quick start

```bash
npm install
cp .env.local.example .env.local
# Fill in Supabase + Stripe values (optional for UI demo — mock listings appear without secrets)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without env vars, browse/detail show **sample listings**. Auth, create listing, checkout, Connect, and webhooks require real credentials.

```bash
npm run build   # production build
npm run start
```

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Copy **Project URL**, **anon key**, and **service_role key** into `.env.local`.
3. In the SQL Editor, run the migration:

   [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)

   This creates tables (`profiles`, `listings`, `listing_images`, `availability_blocks`, `bookings`, `purchases`), RLS policies, the signup → profile trigger, and the public `listing-images` storage bucket policies.

4. Auth → URL configuration: add redirect URLs:

   - `http://localhost:3000/auth/callback`
   - `https://YOUR_VERCEL_DOMAIN/auth/callback`

5. (Optional) Disable email confirmation in Auth settings for local testing.

### RLS summary

| Resource | Read | Write |
|----------|------|-------|
| Active listings | Public | Owners CRUD own |
| Bookings / purchases | Parties (renter/buyer or listing owner) | Create pending as party; **paid updates via service role** after Stripe webhook |
| Availability blocks | With listing | Owners + service role (webhook) |
| Profiles | Authenticated | Own profile |

## Stripe setup

1. Create a [Stripe](https://stripe.com) account (test mode is fine).
2. Enable **Connect** → Express accounts.
3. Set `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, and `PLATFORM_FEE_PERCENT` (default `10`).
4. Webhooks → endpoint: `https://YOUR_DOMAIN/api/webhooks/stripe`  
   Events: `checkout.session.completed` (and optionally `account.updated`).  
   Copy signing secret → `STRIPE_WEBHOOK_SECRET`.
5. Locally: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`

### Checkout behavior

- **Rental:** validates availability (no overlap with paid bookings / availability blocks), creates `pending_payment` booking, Stripe Checkout with rental + deposit line items, `application_fee_amount` ≈ fee% of **rental** (not deposit), `transfer_data.destination` = seller Connect account. Blocked if seller lacks `charges_enabled`.
- **Purchase:** same pattern for sale price; webhook sets purchase `paid` and listing `sold`.
- **Deposits (v1):** refunded **manually** in the Stripe Dashboard after the rental return. Automated deposit refunds are out of scope.

Sellers complete onboarding at **`/account/payouts`**.

## Deploy on Vercel

1. Push this repo to GitHub and import the project in Vercel.
2. Add all env vars from `.env.local.example` (use your production Supabase URL/keys and Stripe live or test keys).
3. Set `NEXT_PUBLIC_APP_URL` to `https://YOUR_VERCEL_DOMAIN`.
4. Deploy. Add the production URL to Supabase Auth redirect allowlist and Stripe webhook endpoints.
5. Re-run the SQL migration on the production Supabase project if it is a separate database.

## App routes

| Path | Purpose |
|------|---------|
| `/` | Landing |
| `/browse` | Filters: category, city, state, rent/sale |
| `/listings/[id]` | Detail + rent date picker or Buy now |
| `/listings/new`, `/listings/[id]/edit` | CRUD + image upload |
| `/dashboard` | My listings, rentals, incoming rentals, purchases |
| `/account/payouts` | Stripe Connect Express onboarding |
| `/terms` | Liability waiver (checkbox required at checkout) |
| `/login`, `/signup` | Supabase Auth |
| `/api/checkout/rental` | Rental Checkout session |
| `/api/checkout/purchase` | Sale Checkout session |
| `/api/connect/onboard` | Express account link |
| `/api/webhooks/stripe` | Signature-verified, idempotent paid updates |

## Out of scope (v2)

- In-app chat / messaging  
- Reviews & ratings  
- Insurance  
- Delivery routing / carrier integration  
- Multi-item cart  
- Native mobile apps  
- Stripe Tax  
- Automated deposit refunds (use Stripe Dashboard refunds in v1)

## Test checklist

- [ ] `npm run build` succeeds  
- [ ] Migration applied; signup creates `profiles` row  
- [ ] Create / edit listing + upload image to `listing-images`  
- [ ] Browse filters by category and city/state  
- [ ] Seller completes Connect; `charges_enabled` true  
- [ ] Rental checkout with terms checkbox → webhook → booking `paid` + availability block  
- [ ] Overlapping rental dates rejected (409)  
- [ ] Purchase checkout → listing status `sold`  
- [ ] Dashboard shows listings, rentals, purchases  

## License

Private / unpublished — rights reserved by the repository owner.
