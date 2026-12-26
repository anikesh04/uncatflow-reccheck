"use server";

import { revalidatePath } from "next/cache";
import { requireWritableSession } from "@/actions/batch-helpers";
import { toggleNeedsClientInputSchema } from "@/lib/uncatflow/types";
import type { ActionResult, BatchMutationResult } from "@/types/domain";

export async function toggleNeedsClientInputAction(
  input: unknown,
): Promise<ActionResult<BatchMutationResult>> {
  const parsed = toggleNeedsClientInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid toggle request.",
    };
  }

  const session = await requireWritableSession();
  if (!session.ok) return session.result;

  const { data: updatedTx, error } = await session.supabase
    .from("transactions")
    .update({
      needs_client_input: parsed.data.needsClientInput,
      updated_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.transactionId)
    .eq("user_id", session.userId)
    .select("*")
    .maybeSingle();

  if (error) {
    return { ok: false, code: "DB_ERROR", message: error.message };
  }
  if (!updatedTx) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Transaction row not found.",
    };
  }

  const { data: batch, error: batchError } = await session.supabase
    .from("statement_batches")
    .select("*")
    .eq("id", updatedTx.batch_id)
    .eq("user_id", session.userId)
    .single();

  if (batchError || !batch) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: batchError?.message ?? "Failed to reload batch state.",
    };
  }

  revalidatePath(`/dashboard/batches/${updatedTx.batch_id}`);
  revalidatePath("/dashboard");

  return { ok: true, data: { batch, transaction: updatedTx } };
}
