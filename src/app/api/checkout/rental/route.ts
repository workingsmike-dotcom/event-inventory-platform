import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  computeApplicationFee,
  getStripe,
  sellerChargesEnabled,
} from "@/lib/stripe";
import { appUrl, hasServiceRole, hasStripeEnv, hasSupabaseEnv } from "@/lib/env";
import { datesOverlap, inclusiveDays } from "@/lib/format";
import type { Listing, Profile } from "@/lib/types";

export async function POST(request: Request) {
  try {
    if (!hasSupabaseEnv() || !hasStripeEnv() || !hasServiceRole()) {
      return NextResponse.json(
        {
          error:
            "Checkout requires Supabase and Stripe environment variables. See .env.local.example.",
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { listingId, startDate, endDate, acceptedTerms } = body as {
      listingId?: string;
      startDate?: string;
      endDate?: string;
      acceptedTerms?: boolean;
    };

    if (!listingId || !startDate || !endDate) {
      return NextResponse.json(
        { error: "listingId, startDate, and endDate are required." },
        { status: 400 }
      );
    }
    if (!acceptedTerms) {
      return NextResponse.json(
        { error: "You must accept the Terms & liability waiver." },
        { status: 400 }
      );
    }
    if (endDate < startDate) {
      return NextResponse.json(
        { error: "End date must be on or after start date." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: listing, error: listingErr } = await admin
      .from("listings")
      .select("*")
      .eq("id", listingId)
      .single();

    if (listingErr || !listing) {
      return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    }

    const l = listing as Listing;
    if (l.status !== "active") {
      return NextResponse.json(
        { error: "Listing is not available." },
        { status: 400 }
      );
    }
    if (l.listing_type === "sale") {
      return NextResponse.json(
        { error: "This listing is sale-only." },
        { status: 400 }
      );
    }
    if (l.owner_id === user.id) {
      return NextResponse.json(
        { error: "You cannot rent your own listing." },
        { status: 400 }
      );
    }
    if (l.rental_price_per_day_cents == null) {
      return NextResponse.json(
        { error: "Listing has no rental price." },
        { status: 400 }
      );
    }

    const days = inclusiveDays(startDate, endDate);
    if (days < l.min_rental_days || days > l.max_rental_days) {
      return NextResponse.json(
        {
          error: `Rental must be between ${l.min_rental_days} and ${l.max_rental_days} days.`,
        },
        { status: 400 }
      );
    }

    // Double-booking check against paid bookings + availability blocks
    const { data: blocks } = await admin
      .from("availability_blocks")
      .select("start_date, end_date")
      .eq("listing_id", listingId);

    const { data: paidBookings } = await admin
      .from("bookings")
      .select("start_date, end_date, status")
      .eq("listing_id", listingId)
      .eq("status", "paid");

    const ranges = [
      ...(blocks ?? []),
      ...(paidBookings ?? []).map((b) => ({
        start_date: b.start_date as string,
        end_date: b.end_date as string,
      })),
    ];

    const conflict = ranges.some((r) =>
      datesOverlap(startDate, endDate, r.start_date, r.end_date)
    );
    if (conflict) {
      return NextResponse.json(
        { error: "Those dates are unavailable (overlapping booking)." },
        { status: 409 }
      );
    }

    const { data: owner } = await admin
      .from("profiles")
      .select("*")
      .eq("id", l.owner_id)
      .single();

    const seller = owner as Profile | null;
    if (!seller?.stripe_connect_account_id) {
      return NextResponse.json(
        {
          error:
            "Seller has not completed payouts setup. They must connect Stripe before accepting bookings.",
        },
        { status: 400 }
      );
    }

    const chargesOk = await sellerChargesEnabled(
      seller.stripe_connect_account_id
    );
    if (!chargesOk) {
      return NextResponse.json(
        {
          error:
            "Seller’s Stripe account cannot accept charges yet. Ask them to finish Connect onboarding.",
        },
        { status: 400 }
      );
    }

    const rentalAmount = days * l.rental_price_per_day_cents;
    const deposit = l.rental_deposit_cents ?? 0;
    const applicationFee = computeApplicationFee(rentalAmount);

    const { data: booking, error: bookErr } = await admin
      .from("bookings")
      .insert({
        listing_id: listingId,
        renter_id: user.id,
        start_date: startDate,
        end_date: endDate,
        rental_amount_cents: rentalAmount,
        deposit_cents: deposit,
        status: "pending_payment",
      })
      .select("id")
      .single();

    if (bookErr || !booking) {
      return NextResponse.json(
        { error: bookErr?.message || "Could not create booking." },
        { status: 500 }
      );
    }

    const stripe = getStripe();
    const lineItems: {
      price_data: {
        currency: string;
        product_data: { name: string; description?: string };
        unit_amount: number;
      };
      quantity: number;
    }[] = [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: `Rental: ${l.title}`,
            description: `${startDate} to ${endDate} (${days} day${days === 1 ? "" : "s"})`,
          },
          unit_amount: rentalAmount,
        },
        quantity: 1,
      },
    ];
    if (deposit > 0) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            name: "Refundable security deposit",
            description:
              "Held as deposit. Refunded manually via Stripe Dashboard after return (v1).",
          },
          unit_amount: deposit,
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      line_items: lineItems,
      success_url: `${appUrl()}/checkout/success?session_id={CHECKOUT_SESSION_ID}&type=rental`,
      cancel_url: `${appUrl()}/checkout/cancel?listing=${listingId}`,
      metadata: {
        type: "rental",
        booking_id: booking.id,
        listing_id: listingId,
        renter_id: user.id,
      },
      payment_intent_data: {
        application_fee_amount: applicationFee,
        transfer_data: {
          destination: seller.stripe_connect_account_id,
        },
        metadata: {
          type: "rental",
          booking_id: booking.id,
          listing_id: listingId,
        },
      },
    });

    await admin
      .from("bookings")
      .update({ stripe_checkout_session_id: session.id })
      .eq("id", booking.id);

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error("rental checkout error", err);
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Checkout failed.",
      },
      { status: 500 }
    );
  }
}
