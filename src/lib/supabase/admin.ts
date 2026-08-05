import { createClient } from "@supabase/supabase-js";
import { hasServiceRole } from "@/lib/env";

/** Service-role client for webhook / payment writes after Stripe validation. */
export function createAdminClient() {
  if (!hasServiceRole()) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY (and public Supabase env) required for admin operations."
    );
  }
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
