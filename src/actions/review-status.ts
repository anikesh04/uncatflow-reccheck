"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  assertBatchOwned,
  requireAuthenticatedSession,
  requireWritableSession,
} from "@/actions/batch-helpers";
import { RECEIPT_PREVIEW_TTL_SECONDS } from "@/lib/queries/receipt-urls";
import {
  markBatchCompletedSchema,
  type MarkBatchCompletedResult,
  type RefreshReceiptUrlResult,
} from "@/lib/uncatflow/review-types";
import type { ActionResult, BatchStatus } from "@/types/domain";

const uuidSchema = z.string().uuid("Invalid transaction identifier.");

export async function markBatchCompletedAction(
  input: unknown,
): Promise<ActionResult<MarkBatchCompletedResult>> {
  const parsed = markBatchCompletedSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid status update.",
    };
  }

  const session = await requireWritableSession();
  if (!session.ok) return session.result;

  const batchCheck = await assertBatchOwned(
    session.supabase,
    session.userId,
    parsed.data.batchId,
  );
  if (!batchCheck.ok) return batchCheck;

  const batch = batchCheck.data;
  let targetStatus: BatchStatus = "completed";

  if (parsed.data.completed) {
    if (batch.discrepancy_cents !== 0 || !batch.is_reconciled) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Batch must balance to $0.00 before marking it completed.",
      };
    }
  } else {
    const { count } = await session.supabase
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("batch_id", batch.id)
      .eq("user_id", session.userId)
      .eq("needs_client_input", true)
      .is("client_responded_at", null)
      .eq("auto_classified_owners_draw", false);

    if (batch.discrepancy_cents !== 0) {
      targetStatus = "math_exception";
    } else if ((count ?? 0) > 0) {
      targetStatus = "awaiting_client";
    } else {
      targetStatus = "draft";
    }
  }

  const { data: updatedBatch, error } = await session.supabase
    .from("statement_batches")
    .update({ status: targetStatus, updated_at: new Date().toISOString() })
    .eq("id", batch.id)
    .eq("user_id", session.userId)
    .select("*")
    .single();

  if (error || !updatedBatch) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: error?.message ?? "Failed to update batch status.",
    };
  }

  revalidatePath(`/dashboard/batches/${batch.id}`);
  revalidatePath("/dashboard");
  return { ok: true, data: { batch: updatedBatch } };
}

export async function refreshReceiptSignedUrlAction(
  transactionId: string,
): Promise<ActionResult<RefreshReceiptUrlResult>> {
  if (!uuidSchema.safeParse(transactionId).success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Invalid transaction identifier.",
    };
  }

  const session = await requireAuthenticatedSession();
  if (!session.ok) return session.result;

  const { data: tx, error } = await session.supabase
    .from("transactions")
    .select("id, receipt_storage_path")
    .eq("id", transactionId)
    .eq("user_id", session.userId)
    .maybeSingle();

  if (error) return { ok: false, code: "DB_ERROR", message: error.message };
  if (!tx || !tx.receipt_storage_path) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "No receipt is attached to this transaction.",
    };
  }

  const { data, error: signError } = await session.supabase.storage
    .from("client-receipts")
    .createSignedUrl(tx.receipt_storage_path, RECEIPT_PREVIEW_TTL_SECONDS);

  if (signError || !data?.signedUrl) {
    return {
      ok: false,
      code: "STORAGE_ERROR",
      message: signError?.message ?? "Unable to generate receipt preview link.",
    };
  }

  return {
    ok: true,
    data: { transactionId: tx.id, signedUrl: data.signedUrl },
  };
}
