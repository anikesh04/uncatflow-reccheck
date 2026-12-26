import "server-only";
import { isUnlimitedClients } from "@/lib/stripe/plans";
import { createClient } from "@/lib/supabase/server";
import { ERR_CLIENT_LIMIT_REACHED, type ActionResult } from "@/types/domain";

export type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function assertActiveClientSlotAvailable(
  supabase: ServerSupabaseClient,
  userId: string,
): Promise<ActionResult<true>> {
  const [subscriptionRes, usageRes, activeCountRes] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("plan")
      .eq("user_id", userId)
      .single(),
    supabase
      .from("usage_credits")
      .select("active_clients_limit")
      .eq("user_id", userId)
      .single(),
    supabase
      .from("clients")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_archived", false),
  ]);

  if (subscriptionRes.error || usageRes.error || activeCountRes.error) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: "Unable to verify active client quota. Please try again.",
    };
  }

  if (
    isUnlimitedClients(subscriptionRes.data.plan, usageRes.data.active_clients_limit)
  ) {
    return { ok: true, data: true };
  }

  const activeCount = activeCountRes.count ?? 0;
  const limit = usageRes.data.active_clients_limit;

  if (activeCount >= limit) {
    return {
      ok: false,
      code: ERR_CLIENT_LIMIT_REACHED,
      message: `Your plan allows up to ${limit} active client${limit === 1 ? "" : "s"}. Upgrade to add more clients or archive an existing client.`,
    };
  }

  return { ok: true, data: true };
}
