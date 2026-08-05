"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ConnectOnboardButton({
  hasAccount,
}: {
  hasAccount: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onboard() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/connect/onboard", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Onboarding failed.");
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("No onboarding URL returned.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Onboarding failed.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button onClick={onboard} disabled={loading}>
        {loading
          ? "Opening Stripe…"
          : hasAccount
            ? "Continue Stripe Connect setup"
            : "Set up payouts with Stripe"}
      </Button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
