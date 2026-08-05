import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  computeApplicationFee,
  getStripe,
  sellerChargesEnabled,
} from "@/lib/stripe";
import { appUrl, hasServiceRole, hasStripeEnv, hasSupabaseEnv } from "@/lib/env";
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
    const { listingId, acceptedTerms } = body as {
      listingId?: string;
      acceptedTerms?: boolean;
    };

    if (!listingId) {
      return NextResponse.json(
        { error: "listingId is required." },
        { status: 400 }
      );
    }
    if (!acceptedTerms) {
      return NextResponse.json(
        { error: "You must accept the Terms & liability waiver." },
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
    if (l.listing_type === "rent") {
      return NextResponse.json(
        { error: "This listing is rent-only." },
        { status: 400 }
      );
    }
    if (l.owner_id === user.id) {
      return NextResponse.json(
        { error: "You cannot buy your own listing." },
        { status: 400 }
      );
    }
    if (l.sale_price_cents == null) {
      return NextResponse.json(
        { error: "Listing has no sale price." },
        { status: 400 }
      );
    }

    const { data: existingPaid } = await admin
      .from("purchases")
      .select("id")
      .eq("listing_id", listingId)
      .eq("status", "paid")
      .maybeSingle();

    if (existingPaid) {
      return NextResponse.json(
        { error: "This listing has already been sold." },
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
            "Seller has not completed payouts setup. They must connect Stripe before accepting sales.",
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

    const amount = l.sale_price_cents;
    const applicationFee = computeApplicationFee(amount);

    const { data: purchase, error: purchErr } = await admin
      .from("purchases")
      .insert({
        listing_id: listingId,
        buyer_id: user.id,
        amount_cents: amount,
        status: "pending_payment",
      })
      .select("id")
      .single();

    if (purchErr || !purchase) {
      return NextResponse.json(
        { error: purchErr?.message || "Could not create purchase." },
        { status: 500 }
      );
    }

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `Purchase: ${l.title}`,
              description: `${l.quantity} item(s) · ${l.city}, ${l.state}`,
            },
            unit_amount: amount,
          },
          quantity: 1,
        },
      ],
      success_url: `${appUrl()}/checkout/success?session_id={CHECKOUT_SESSION_ID}&type=purchase`,
      cancel_url: `${appUrl()}/checkout/cancel?listing=${listingId}`,
      metadata: {
        type: "purchase",
        purchase_id: purchase.id,
        listing_id: listingId,
        buyer_id: user.id,
      },
      payment_intent_data: {
        application_fee_amount: applicationFee,
        transfer_data: {
          destination: seller.stripe_connect_account_id,
        },
        metadata: {
          type: "purchase",
          purchase_id: purchase.id,
          listing_id: listingId,
        },
      },
    });

    await admin
      .from("purchases")
      .update({ stripe_checkout_session_id: session.id })
      .eq("id", purchase.id);

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error("purchase checkout error", err);
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Checkout failed.",
      },
      { status: 500 }
    );
  }
}
