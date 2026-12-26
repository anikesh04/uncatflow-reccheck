"use server";

import { revalidatePath } from "next/cache";
import {
  assertBatchOwned,
  requireWritableSession,
} from "@/actions/batch-helpers";
import {
  applyOwnersDrawSweepSchema,
  OWNERS_DRAW_CATEGORY,
  updateFinalCategorySchema,
  type OwnersDrawSweepResult,
  type ReviewCategoryResult,
} from "@/lib/uncatflow/review-types";
import type { ActionResult } from "@/types/domain";

function revalidateBatchPaths(batchId: string) {
  revalidatePath(`/dashboard/batches/${batchId}`);
  revalidatePath("/dashboard");
}

export async function updateFinalCategoryAction(
  input: unknown,
): Promise<ActionResult<ReviewCategoryResult>> {
  const parsed = updateFinalCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid category update.",
    };
  }

  const session = await requireWritableSession();
  if (!session.ok) return session.result;

  const normalizedCategory = parsed.data.finalCategory?.trim() || null;

  const { data: existing, error: fetchError } = await session.supabase
    .from("transactions")
    .select("id, batch_id, auto_classified_owners_draw")
    .eq("id", parsed.data.transactionId)
    .eq("user_id", session.userId)
    .maybeSingle();

  if (fetchError) {
    return { ok: false, code: "DB_ERROR", message: fetchError.message };
  }
  if (!existing) {
    return { ok: false, code: "NOT_FOUND", message: "Transaction not found." };
  }

  const keepOwnersDrawFlag =
    existing.auto_classified_owners_draw &&
    normalizedCategory === OWNERS_DRAW_CATEGORY;

  const { data: updatedTx, error } = await session.supabase
    .from("transactions")
    .update({
      final_category: normalizedCategory,
      auto_classified_owners_draw: keepOwnersDrawFlag,
      updated_at: new Date().toISOString(),
    })
    .eq("id", existing.id)
    .eq("user_id", session.userId)
    .select("*")
    .single();

  if (error || !updatedTx) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: error?.message ?? "Failed to save final category.",
    };
  }

  revalidateBatchPaths(existing.batch_id);
  return { ok: true, data: { transaction: updatedTx } };
}

export async function applyOwnersDrawSweepAction(
  input: unknown,
): Promise<ActionResult<OwnersDrawSweepResult>> {
  const parsed = applyOwnersDrawSweepSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid sweep request.",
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

  const { data: updatedRows, error } = await session.supabase
    .from("transactions")
    .update({
      final_category: OWNERS_DRAW_CATEGORY,
      auto_classified_owners_draw: true,
      updated_at: new Date().toISOString(),
    })
    .eq("batch_id", parsed.data.batchId)
    .eq("user_id", session.userId)
    .eq("needs_client_input", true)
    .is("client_responded_at", null)
    .select("*");

  if (error) {
    return { ok: false, code: "DB_ERROR", message: error.message };
  }

  revalidateBatchPaths(parsed.data.batchId);
  return {
    ok: true,
    data: {
      batch: batchCheck.data,
      updatedTransactions: updatedRows ?? [],
      updatedCount: updatedRows?.length ?? 0,
    },
  };
}
