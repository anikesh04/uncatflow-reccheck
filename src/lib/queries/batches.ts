import "server-only";
import { isUnlimitedClients } from "@/lib/stripe/plans";
import { createClient } from "@/lib/supabase/server";
import type {
  QuotaSummary,
  ReconciliationPayload,
  StatementBatch,
} from "@/types/domain";

export async function getClientBatches(
  clientId: string,
): Promise<StatementBatch[]> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("UNAUTHORIZED");
  }

  const { data, error } = await supabase
    .from("statement_batches")
    .select("*")
    .eq("user_id", user.id)
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load statement batches: ${error.message}`);
  }

  return data ?? [];
}

export async function getBatchReconciliationPayload(
  batchId: string,
): Promise<ReconciliationPayload | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("UNAUTHORIZED");
  }

  const { data: batch, error: batchError } = await supabase
    .from("statement_batches")
    .select("*")
    .eq("id", batchId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (batchError) {
    throw new Error(`Failed to load batch: ${batchError.message}`);
  }
  if (!batch) {
    return null;
  }

  const [clientRes, txRes, subRes, usageRes, activeClientsRes] =
    await Promise.all([
      supabase
        .from("clients")
        .select("*")
        .eq("id", batch.client_id)
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("transactions")
        .select("*")
        .eq("batch_id", batch.id)
        .eq("user_id", user.id)
        .order("row_index", { ascending: true })
        .order("tx_date", { ascending: true }),
      supabase
        .from("subscriptions")
        .select("plan, status, stripe_customer_id")
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("usage_credits")
        .select("pdf_pages_used, pdf_pages_limit, active_clients_limit")
        .eq("user_id", user.id)
        .single(),
      supabase
        .from("clients")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_archived", false),
    ]);

  if (clientRes.error || !clientRes.data) {
    throw new Error(
      `Failed to load batch client: ${clientRes.error?.message ?? "Missing client."}`,
    );
  }
  if (txRes.error) {
    throw new Error(`Failed to load transactions: ${txRes.error.message}`);
  }
  if (subRes.error || usageRes.error) {
    throw new Error("Failed to load account quota.");
  }

  const quota: QuotaSummary = {
    plan: subRes.data.plan,
    subscriptionStatus: subRes.data.status,
    pdfPagesUsed: usageRes.data.pdf_pages_used,
    pdfPagesLimit: usageRes.data.pdf_pages_limit,
    activeClientsCount: activeClientsRes.count ?? 0,
    activeClientsLimit: usageRes.data.active_clients_limit,
    isUnlimitedClients: isUnlimitedClients(
      subRes.data.plan,
      usageRes.data.active_clients_limit,
    ),
    hasStripeCustomer: Boolean(subRes.data.stripe_customer_id),
  };

  return {
    batch,
    client: clientRes.data,
    transactions: txRes.data ?? [],
    quota,
  };
}
