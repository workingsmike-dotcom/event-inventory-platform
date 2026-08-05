import { redirect } from "next/navigation";
import { ConnectOnboardButton } from "@/components/account/connect-onboard-button";
import { hasSupabaseEnv, hasStripeEnv } from "@/lib/env";
import { tryCreateClient } from "@/lib/supabase/server";
import { tryGetStripe } from "@/lib/stripe";

export const metadata = { title: "Payouts" };
export const dynamic = "force-dynamic";

export default async function PayoutsPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; refresh?: string }>;
}) {
  const sp = await searchParams;

  if (!hasSupabaseEnv()) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <h1 className="font-[family-name:var(--font-display)] text-3xl">
          Payouts
        </h1>
        <p className="mt-4 text-[var(--muted-foreground)]">
          Configure Supabase and Stripe to enable Connect Express onboarding.
        </p>
      </div>
    );
  }

  const supabase = await tryCreateClient();
  if (!supabase) redirect("/login?next=/account/payouts");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account/payouts");

  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_connect_account_id, display_name")
    .eq("id", user.id)
    .single();

  let chargesEnabled: boolean | null = null;
  const accountId = profile?.stripe_connect_account_id as string | null;
  if (accountId && hasStripeEnv()) {
    try {
      const stripe = tryGetStripe();
      if (stripe) {
        const account = await stripe.accounts.retrieve(accountId);
        chargesEnabled = Boolean(account.charges_enabled);
      }
    } catch {
      chargesEnabled = null;
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl">
        Payouts
      </h1>
      <p className="mt-2 text-[var(--muted-foreground)]">
        Sellers receive rental and sale proceeds via Stripe Connect Express.
        The platform takes an application fee (see{" "}
        <code className="text-xs">PLATFORM_FEE_PERCENT</code>).
      </p>

      {sp.connected && (
        <p className="mt-4 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Returned from Stripe — check status below. If onboarding is
          incomplete, continue setup.
        </p>
      )}
      {sp.refresh && (
        <p className="mt-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Onboarding link expired. Start again below.
        </p>
      )}

      <div className="mt-8 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="text-sm">
          <p>
            <span className="text-[var(--muted-foreground)]">Account: </span>
            {accountId ? (
              <code className="text-xs">{accountId}</code>
            ) : (
              "Not connected"
            )}
          </p>
          <p className="mt-2">
            <span className="text-[var(--muted-foreground)]">
              Charges enabled:{" "}
            </span>
            {chargesEnabled === null
              ? accountId
                ? "Unknown"
                : "—"
              : chargesEnabled
                ? "Yes"
                : "No — finish onboarding"}
          </p>
        </div>

        {!hasStripeEnv() ? (
          <p className="text-sm text-amber-800">
            STRIPE_SECRET_KEY is not set.
          </p>
        ) : (
          <ConnectOnboardButton hasAccount={Boolean(accountId)} />
        )}
      </div>

      <p className="mt-6 text-sm text-[var(--muted-foreground)]">
        Listings cannot accept checkout until <em>charges_enabled</em> is true
        on your Connect account.
      </p>
    </div>
  );
}
