import Stripe from "stripe";
import { hasStripeEnv, platformFeePercent } from "@/lib/env";

let stripeSingleton: Stripe | null = null;

export function getStripe(): Stripe {
  if (!hasStripeEnv()) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }
  if (!stripeSingleton) {
    stripeSingleton = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2026-07-29.dahlia",
      typescript: true,
    });
  }
  return stripeSingleton;
}

export function tryGetStripe(): Stripe | null {
  if (!hasStripeEnv()) return null;
  return getStripe();
}

export function computeApplicationFee(amountCents: number): number {
  const pct = platformFeePercent();
  return Math.round((amountCents * pct) / 100);
}

export async function sellerChargesEnabled(
  connectAccountId: string
): Promise<boolean> {
  const stripe = getStripe();
  const account = await stripe.accounts.retrieve(connectAccountId);
  return Boolean(account.charges_enabled);
}
