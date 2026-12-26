import "server-only";
import { isBillingRestrictedStatus } from "@/lib/stripe/plans";
import { isSupabaseConfigured } from "@/lib/env";
import type { ServerSupabaseClient } from "@/lib/queries/client-quota";
import { assertBillingActiveForWrite } from "@/lib/stripe/quota";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, StatementBatch } from "@/types/domain";

export type AuthSessionResult =
  | { ok: true; supabase: ServerSupabaseClient; userId: string }
  | { ok: false; result: ActionResult<never> };

export async function requireAuthenticatedSession(): Promise<AuthSessionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      result: {
        ok: false,
        code: "CONFIG_ERROR",
        message: "Supabase is not configured.",
      },
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      result: {
        ok: false,
        code: "UNAUTHORIZED",
        message: "Please sign in first.",
      },
    };
  }

  return { ok: true, supabase, userId: user.id };
}

export async function requireWritableSession(): Promise<AuthSessionResult> {
  const session = await requireAuthenticatedSession();
  if (!session.ok) return session;

  const billingCheck = await assertBillingActiveForWrite(
    session.supabase,
    session.userId,
  );
  if (!billingCheck.ok) {
    return { ok: false, result: billingCheck };
  }

  return session;
}

export { isBillingRestrictedStatus };

export async function assertClientOwned(
  supabase: ServerSupabaseClient,
  userId: string,
  clientId: string,
): Promise<ActionResult<{ id: string; default_deadline_day: number }>> {
  const { data, error } = await supabase
    .from("clients")
    .select("id, default_deadline_day")
    .eq("id", clientId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return { ok: false, code: "DB_ERROR", message: error.message };
  }
  if (!data) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Selected client was not found.",
    };
  }
  return { ok: true, data };
}

export async function assertBatchOwned(
  supabase: ServerSupabaseClient,
  userId: string,
  batchId: string,
): Promise<ActionResult<StatementBatch>> {
  const { data, error } = await supabase
    .from("statement_batches")
    .select("*")
    .eq("id", batchId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return { ok: false, code: "DB_ERROR", message: error.message };
  }
  if (!data) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Statement batch was not found.",
    };
  }
  return { ok: true, data };
}

export function sanitizeStorageFileName(fileName: string): string {
  const base = fileName.replace(/^.*[\\/]/, "").trim();
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, "_");
  return (cleaned || "statement").slice(0, 120);
}

export function buildStatementStoragePath(
  userId: string,
  batchId: string,
  fileName: string,
): string {
  return `${userId}/${batchId}/${sanitizeStorageFileName(fileName)}`;
}

/**
 * Re-reads DB-generated discrepancy_cents & updates batch status between
 * 'math_exception' and 'draft' without overwriting later workflow states.
 */
export async function syncBatchReconciliationStatus(
  supabase: ServerSupabaseClient,
  userId: string,
  batchId: string,
): Promise<ActionResult<StatementBatch>> {
  const { data: freshBatch, error: fetchError } = await supabase
    .from("statement_batches")
    .select("*")
    .eq("id", batchId)
    .eq("user_id", userId)
    .single();

  if (fetchError || !freshBatch) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: fetchError?.message ?? "Failed to read updated batch totals.",
    };
  }

  const canAutoTransition =
    freshBatch.status === "draft" || freshBatch.status === "math_exception";
  const targetStatus =
    freshBatch.discrepancy_cents !== 0 ? "math_exception" : "draft";

  if (!canAutoTransition || freshBatch.status === targetStatus) {
    return { ok: true, data: freshBatch };
  }

  const { data: updatedBatch, error: updateError } = await supabase
    .from("statement_batches")
    .update({
      status: targetStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", batchId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (updateError || !updatedBatch) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: updateError?.message ?? "Failed to update batch status.",
    };
  }

  return { ok: true, data: updatedBatch };
}
