import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { appUrl, hasServiceRole, hasStripeEnv, hasSupabaseEnv } from "@/lib/env";

export async function POST() {
  try {
    if (!hasSupabaseEnv() || !hasStripeEnv() || !hasServiceRole()) {
      return NextResponse.json(
        {
          error:
            "Connect onboarding requires Supabase and Stripe environment variables.",
        },
        { status: 503 }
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
    const { data: profile } = await admin
      .from("profiles")
      .select("stripe_connect_account_id")
      .eq("id", user.id)
      .single();

    const stripe = getStripe();
    let accountId = profile?.stripe_connect_account_id as string | null;

    if (!accountId) {
      const account = await stripe.accounts.create({
        type: "express",
        email: user.email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        metadata: { user_id: user.id },
      });
      accountId = account.id;
      await admin
        .from("profiles")
        .update({ stripe_connect_account_id: accountId })
        .eq("id", user.id);
    }

    const link = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${appUrl()}/account/payouts?refresh=1`,
      return_url: `${appUrl()}/account/payouts?connected=1`,
      type: "account_onboarding",
    });

    return NextResponse.json({ url: link.url });
  } catch (err) {
    console.error("connect onboard error", err);
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Onboarding failed.",
      },
      { status: 500 }
    );
  }
}
