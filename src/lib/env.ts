/**
 * Env helpers — mock-friendly when secrets are missing.
 */

export function hasSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function hasServiceRole(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && hasSupabaseEnv());
}

export function hasStripeEnv(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function appUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}

export function platformFeePercent(): number {
  const n = Number(process.env.PLATFORM_FEE_PERCENT ?? "10");
  return Number.isFinite(n) && n >= 0 ? n : 10;
}
