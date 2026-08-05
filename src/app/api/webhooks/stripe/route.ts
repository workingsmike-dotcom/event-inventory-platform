import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { hasServiceRole, hasStripeEnv } from "@/lib/env";

export const runtime = "nodejs";

async function markBookingPaid(
  admin: ReturnType<typeof createAdminClient>,
  session: Stripe.Checkout.Session
) {
  const bookingId = session.metadata?.booking_id;
  if (!bookingId) return;

  const { data: booking } = await admin
    .from("bookings")
    .select("id, status, listing_id, start_date, end_date")
    .eq("id", bookingId)
    .single();

  if (!booking) return;
  // Idempotent: already paid
  if (booking.status === "paid") return;

  await admin
    .from("bookings")
    .update({
      status: "paid",
      stripe_checkout_session_id: session.id,
    })
    .eq("id", bookingId);

  // Create availability block to prevent double-booking
  const { data: existingBlock } = await admin
    .from("availability_blocks")
    .select("id")
    .eq("booking_id", bookingId)
    .maybeSingle();

  if (!existingBlock) {
    await admin.from("availability_blocks").insert({
      listing_id: booking.listing_id,
      start_date: booking.start_date,
      end_date: booking.end_date,
      booking_id: bookingId,
    });
  }
}

async function markPurchasePaid(
  admin: ReturnType<typeof createAdminClient>,
  session: Stripe.Checkout.Session
) {
  const purchaseId = session.metadata?.purchase_id;
  const listingId = session.metadata?.listing_id;
  if (!purchaseId) return;

  const { data: purchase } = await admin
    .from("purchases")
    .select("id, status, listing_id")
    .eq("id", purchaseId)
    .single();

  if (!purchase) return;
  if (purchase.status === "paid") return;

  await admin
    .from("purchases")
    .update({
      status: "paid",
      stripe_checkout_session_id: session.id,
    })
    .eq("id", purchaseId);

  const lid = listingId || purchase.listing_id;
  await admin
    .from("listings")
    .update({ status: "sold" })
    .eq("id", lid);
}

export async function POST(request: Request) {
  if (!hasStripeEnv() || !hasServiceRole()) {
    return NextResponse.json(
      { error: "Webhook dependencies not configured." },
      { status: 503 }
    );
  }

  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "STRIPE_WEBHOOK_SECRET is not set." },
      { status: 503 }
    );
  }

  const body = await request.text();
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error("webhook signature verification failed", err);
    return NextResponse.json(
      { error: "Invalid signature." },
      { status: 400 }
    );
  }

  try {
    const admin = createAdminClient();

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status === "paid") {
        const type = session.metadata?.type;
        if (type === "rental") {
          await markBookingPaid(admin, session);
        } else if (type === "purchase") {
          await markPurchasePaid(admin, session);
        }
      }
    }

    if (event.type === "account.updated") {
      // No-op for MVP; charges_enabled checked at checkout time.
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("webhook handler error", err);
    return NextResponse.json(
      { error: "Webhook handler failed." },
      { status: 500 }
    );
  }
}
