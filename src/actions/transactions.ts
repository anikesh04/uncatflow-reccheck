"use server";

import { revalidatePath } from "next/cache";
import {
  assertBatchOwned,
  requireWritableSession,
  syncBatchReconciliationStatus,
} from "@/actions/batch-helpers";
import { addTransactionSchema, updateTransactionSchema } from "@/lib/reccheck/types";
import type { Database } from "@/types/database.types";
import type { ActionResult, BatchMutationResult } from "@/types/domain";

type TransactionUpdate = Database["public"]["Tables"]["transactions"]["Update"];

function revalidateBatch(batchId: string) {
  revalidatePath(`/dashboard/batches/${batchId}`);
  revalidatePath("/dashboard");
}

export async function updateTransactionAction(
  input: unknown,
): Promise<ActionResult<BatchMutationResult>> {
  const parsed = updateTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid transaction update.",
    };
  }

  const session = await requireWritableSession();
  if (!session.ok) return session.result;

  const patch: TransactionUpdate = {
    updated_at: new Date().toISOString(),
  };
  if (parsed.data.txDate !== undefined) patch.tx_date = parsed.data.txDate;
  if (parsed.data.rawDescription !== undefined) {
    patch.raw_description = parsed.data.rawDescription;
  }
  if (parsed.data.txType !== undefined) patch.tx_type = parsed.data.txType;
  if (parsed.data.amountCents !== undefined) {
    patch.amount_cents = parsed.data.amountCents;
  }
  // Auto-clear math anomaly flag when amount or debit/credit direction is edited.
  if (parsed.data.amountCents !== undefined || parsed.data.txType !== undefined) {
    patch.is_math_anomaly = false;
    patch.anomaly_reason = null;
  }

  const { data: updatedTx, error } = await session.supabase
    .from("transactions")
    .update(patch)
    .eq("id", parsed.data.transactionId)
    .eq("user_id", session.userId)
    .select("*")
    .maybeSingle();

  if (error) return { ok: false, code: "DB_ERROR", message: error.message };
  if (!updatedTx) {
    return { ok: false, code: "NOT_FOUND", message: "Transaction row not found." };
  }

  const synced = await syncBatchReconciliationStatus(
    session.supabase,
    session.userId,
    updatedTx.batch_id,
  );
  if (!synced.ok) return synced;

  revalidateBatch(updatedTx.batch_id);
  return { ok: true, data: { batch: synced.data, transaction: updatedTx } };
}

export async function flipTransactionTypeAction(
  transactionId: string,
): Promise<ActionResult<BatchMutationResult>> {
  const session = await requireWritableSession();
  if (!session.ok) return session.result;

  const { data: row, error } = await session.supabase
    .from("transactions")
    .select("id, tx_type")
    .eq("id", transactionId)
    .eq("user_id", session.userId)
    .maybeSingle();

  if (error) return { ok: false, code: "DB_ERROR", message: error.message };
  if (!row) {
    return { ok: false, code: "NOT_FOUND", message: "Transaction row not found." };
  }

  return updateTransactionAction({
    transactionId,
    txType: row.tx_type === "credit" ? "debit" : "credit",
  });
}

export async function addTransactionAction(
  input: unknown,
): Promise<ActionResult<BatchMutationResult>> {
  const parsed = addTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid transaction row.",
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

  const { data: lastRow } = await session.supabase
    .from("transactions")
    .select("row_index")
    .eq("batch_id", parsed.data.batchId)
    .eq("user_id", session.userId)
    .order("row_index", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: insertedTx, error } = await session.supabase
    .from("transactions")
    .insert({
      batch_id: parsed.data.batchId,
      user_id: session.userId,
      row_index: lastRow ? lastRow.row_index + 1 : 0,
      tx_date: parsed.data.txDate,
      raw_description: parsed.data.rawDescription,
      tx_type: parsed.data.txType,
      amount_cents: parsed.data.amountCents,
      is_math_anomaly: false,
      needs_client_input: batchCheck.data.source_type === "uncat_csv",
    })
    .select("*")
    .single();

  if (error || !insertedTx) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: error?.message ?? "Failed to add transaction row.",
    };
  }

  const synced = await syncBatchReconciliationStatus(
    session.supabase,
    session.userId,
    parsed.data.batchId,
  );
  if (!synced.ok) return synced;

  revalidateBatch(parsed.data.batchId);
  return { ok: true, data: { batch: synced.data, transaction: insertedTx } };
}

export async function deleteTransactionAction(
  transactionId: string,
): Promise<ActionResult<BatchMutationResult>> {
  const session = await requireWritableSession();
  if (!session.ok) return session.result;

  const { data: deletedTx, error } = await session.supabase
    .from("transactions")
    .delete()
    .eq("id", transactionId)
    .eq("user_id", session.userId)
    .select("id, batch_id")
    .maybeSingle();

  if (error) return { ok: false, code: "DB_ERROR", message: error.message };
  if (!deletedTx) {
    return { ok: false, code: "NOT_FOUND", message: "Transaction row not found." };
  }

  const synced = await syncBatchReconciliationStatus(
    session.supabase,
    session.userId,
    deletedTx.batch_id,
  );
  if (!synced.ok) return synced;

  revalidateBatch(deletedTx.batch_id);
  return {
    ok: true,
    data: { batch: synced.data, deletedTransactionId: deletedTx.id },
  };
}
