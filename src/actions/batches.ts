"use server";

import { revalidatePath } from "next/cache";
import {
  assertBatchOwned,
  assertClientOwned,
  buildStatementStoragePath,
  requireWritableSession,
  syncBatchReconciliationStatus,
} from "@/actions/batch-helpers";
import { checkPdfQuota } from "@/lib/queries/pdf-quota";
import { ingestUploadedBatch } from "@/lib/reccheck/ingest-batch";
import {
  prepareBatchUploadSchema,
  processBatchSchema,
  updateBatchBalancesSchema,
} from "@/lib/reccheck/types";
import type { Database } from "@/types/database.types";
import type { ActionResult, BatchMutationResult, StatementBatch } from "@/types/domain";

type BatchUpdate = Database["public"]["Tables"]["statement_batches"]["Update"];

export interface PreparedBatchUpload {
  batchId: string;
  storagePath: string;
  contentType: "application/pdf" | "text/csv";
}

export async function prepareBatchUploadAction(
  input: unknown,
): Promise<ActionResult<PreparedBatchUpload>> {
  const parsed = prepareBatchUploadSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid upload request." };
  }
  const lower = parsed.data.fileName.toLowerCase();
  const isPdf = parsed.data.sourceType === "pdf_statement";
  if (isPdf ? !lower.endsWith(".pdf") : !lower.endsWith(".csv")) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: isPdf ? "Please select a .pdf bank or credit card statement." : "Please select a .csv QBO/Xero export file.",
    };
  }
  const session = await requireWritableSession();
  if (!session.ok) return session.result;
  const clientCheck = await assertClientOwned(session.supabase, session.userId, parsed.data.clientId);
  if (!clientCheck.ok) return clientCheck;
  if (isPdf) {
    const preflight = await checkPdfQuota(session.supabase, session.userId, 1);
    if (!preflight.ok) return preflight;
  }
  const batchId = crypto.randomUUID();
  return {
    ok: true,
    data: {
      batchId,
      storagePath: buildStatementStoragePath(session.userId, batchId, parsed.data.fileName),
      contentType: isPdf ? "application/pdf" : "text/csv",
    },
  };
}

export async function processBatchAction(input: unknown): Promise<ActionResult<StatementBatch>> {
  const parsed = processBatchSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid batch payload." };
  }
  const session = await requireWritableSession();
  if (!session.ok) return session.result;
  const { batchId, clientId, title, sourceType, storagePath } = parsed.data;
  if (!storagePath.startsWith(`${session.userId}/${batchId}/`) || storagePath.includes("..")) {
    return { ok: false, code: "STORAGE_ERROR", message: "Invalid storage object path prefix." };
  }
  const clientCheck = await assertClientOwned(session.supabase, session.userId, clientId);
  if (!clientCheck.ok) {
    await session.supabase.storage.from("bank-statements").remove([storagePath]);
    return clientCheck;
  }
  const result = await ingestUploadedBatch({
    supabase: session.supabase,
    userId: session.userId,
    batchId,
    clientId,
    title,
    sourceType,
    storagePath,
  });
  if (result.ok) {
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/batches/${batchId}`);
  }
  return result;
}

export async function updateBatchBalancesAction(
  input: unknown,
): Promise<ActionResult<BatchMutationResult>> {
  const parsed = updateBatchBalancesSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid balance values." };
  }
  const session = await requireWritableSession();
  if (!session.ok) return session.result;
  const existing = await assertBatchOwned(session.supabase, session.userId, parsed.data.batchId);
  if (!existing.ok) return existing;

  const patch: BatchUpdate = { updated_at: new Date().toISOString() };
  if (parsed.data.title !== undefined) patch.title = parsed.data.title;
  if (parsed.data.openingBalanceCents !== undefined) patch.opening_balance_cents = parsed.data.openingBalanceCents;
  if (parsed.data.closingBalanceCents !== undefined) patch.closing_balance_cents = parsed.data.closingBalanceCents;

  const { error } = await session.supabase
    .from("statement_batches")
    .update(patch)
    .eq("id", parsed.data.batchId)
    .eq("user_id", session.userId);
  if (error) return { ok: false, code: "DB_ERROR", message: error.message };

  const synced = await syncBatchReconciliationStatus(session.supabase, session.userId, parsed.data.batchId);
  if (!synced.ok) return synced;
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/batches/${parsed.data.batchId}`);
  return { ok: true, data: { batch: synced.data } };
}

export async function deleteBatchAction(batchId: string): Promise<ActionResult<{ id: string }>> {
  const session = await requireWritableSession();
  if (!session.ok) return session.result;
  const existing = await assertBatchOwned(session.supabase, session.userId, batchId);
  if (!existing.ok) return existing;

  const { error } = await session.supabase
    .from("statement_batches")
    .delete()
    .eq("id", batchId)
    .eq("user_id", session.userId);
  if (error) return { ok: false, code: "DB_ERROR", message: error.message };

  if (existing.data.storage_file_path) {
    await session.supabase.storage.from("bank-statements").remove([existing.data.storage_file_path]);
  }
  revalidatePath("/dashboard");
  return { ok: true, data: { id: batchId } };
}
