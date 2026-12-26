import "server-only";
import { isUnlimitedClients } from "@/lib/stripe/plans";
import { createClient } from "@/lib/supabase/server";
import type { DashboardContextData, QuotaSummary } from "@/types/domain";

export async function getDashboardContext(): Promise<DashboardContextData> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("UNAUTHORIZED");
  }

  const [profileRes, subscriptionRes, usageRes, clientsRes, batchesRes] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("usage_credits")
        .select("*")
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("clients")
        .select("*")
        .eq("user_id", user.id)
        .order("is_archived", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("statement_batches")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

  if (profileRes.error || !profileRes.data) {
    throw new Error(
      `Failed to load profile: ${profileRes.error?.message ?? "Missing row. Verify handle_new_user trigger."}`,
    );
  }
  if (subscriptionRes.error || !subscriptionRes.data) {
    throw new Error(
      `Failed to load subscription: ${subscriptionRes.error?.message ?? "Missing row."}`,
    );
  }
  if (usageRes.error || !usageRes.data) {
    throw new Error(
      `Failed to load usage credits: ${usageRes.error?.message ?? "Missing row."}`,
    );
  }
  if (clientsRes.error) {
    throw new Error(`Failed to load clients: ${clientsRes.error.message}`);
  }
  if (batchesRes.error) {
    throw new Error(`Failed to load batches: ${batchesRes.error.message}`);
  }

  const clients = clientsRes.data ?? [];
  const batches = batchesRes.data ?? [];
  const activeClientsCount = clients.filter((c) => !c.is_archived).length;
  const subscription = subscriptionRes.data;
  const usageCredits = usageRes.data;

  const quota: QuotaSummary = {
    plan: subscription.plan,
    subscriptionStatus: subscription.status,
    pdfPagesUsed: usageCredits.pdf_pages_used,
    pdfPagesLimit: usageCredits.pdf_pages_limit,
    activeClientsCount,
    activeClientsLimit: usageCredits.active_clients_limit,
    isUnlimitedClients: isUnlimitedClients(
      subscription.plan,
      usageCredits.active_clients_limit,
    ),
    hasStripeCustomer: Boolean(subscription.stripe_customer_id),
  };

  return {
    profile: profileRes.data,
    subscription,
    usageCredits,
    clients,
    batches,
    quota,
  };
}
