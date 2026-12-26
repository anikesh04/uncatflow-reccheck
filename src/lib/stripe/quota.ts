import "server-only";
import type { ServerSupabaseClient } from "@/lib/queries/client-quota";
import { isBillingRestrictedStatus } from "@/lib/stripe/plans";
import { ERR_BILLING_INACTIVE, type ActionResult } from "@/types/domain";

export async function assertBillingActiveForWrite(
  supabase: ServerSupabaseClient,
  userId: string,
): Promise<ActionResult<true>> {
  const { data, error } = await supabase
    .from("subscriptions")
    .select("status")
    .eq("user_id", userId)
    .single();

  if (error || !data) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: "Unable to verify subscription billing status. Please try again.",
    };
  }

  if (isBillingRestrictedStatus(data.status)) {
    const label = data.status === "past_due" ? "past due" : "canceled";
    return {
      ok: false,
      code: ERR_BILLING_INACTIVE,
      message: `Your subscription is ${label}. Batches are read-only and CSV exports are locked until billing is restored.`,
    };
  }

  return { ok: true, data: true };
}
