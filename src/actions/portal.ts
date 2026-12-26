"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createAnonClient } from "@/lib/supabase/anon";
import {
  buildReceiptStoragePath,
  clientResponseSchema,
  receiptUploadRequestSchema,
  resolveReceiptMimeType,
  type SignedReceiptUploadResult,
} from "@/lib/uncatflow/types";
import type { ActionResult } from "@/types/domain";

interface VerifiedPortalContext {
  batchId: string;
  userId: string;
}

async function verifyActiveTokenAndTransaction(
  token: string,
  transactionId: string,
): Promise<ActionResult<VerifiedPortalContext>> {
  const admin = createAdminClient();
  const { data: batch, error: batchError } = await admin
    .from("statement_batches")
    .select("id, user_id, magic_link_expires_at")
    .eq("magic_link_token", token)
    .maybeSingle();

  if (batchError) {
    return { ok: false, code: "DB_ERROR", message: batchError.message };
  }
  if (!batch || Date.parse(batch.magic_link_expires_at) <= Date.now()) {
    return {
      ok: false,
      code: "INVALID_OR_EXPIRED_MAGIC_LINK",
      message: "This Magic Link is invalid or has expired.",
    };
  }

  const { data: tx, error: txError } = await admin
    .from("transactions")
    .select("id")
    .eq("id", transactionId)
    .eq("batch_id", batch.id)
    .eq("needs_client_input", true)
    .maybeSingle();

  if (txError) {
    return { ok: false, code: "DB_ERROR", message: txError.message };
  }
  if (!tx) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "This transaction is not available for clarification.",
    };
  }

  return { ok: true, data: { batchId: batch.id, userId: batch.user_id } };
}

export async function createReceiptUploadUrlAction(
  input: unknown,
): Promise<ActionResult<SignedReceiptUploadResult>> {
  const parsed = receiptUploadRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid receipt upload request.",
    };
  }

  const mimeType = resolveReceiptMimeType(
    parsed.data.fileName,
    parsed.data.contentType,
  );
  if (!mimeType) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Only JPG, PNG, WebP images and PDF receipts are supported.",
    };
  }

  const verified = await verifyActiveTokenAndTransaction(
    parsed.data.token,
    parsed.data.transactionId,
  );
  if (!verified.ok) return verified;

  const storagePath = buildReceiptStoragePath(
    verified.data.userId,
    verified.data.batchId,
    parsed.data.transactionId,
    parsed.data.fileName,
  );

  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from("client-receipts")
    .createSignedUploadUrl(storagePath, { upsert: true });

  if (error || !data) {
    return {
      ok: false,
      code: "STORAGE_ERROR",
      message: error?.message ?? "Could not prepare receipt upload.",
    };
  }

  return {
    ok: true,
    data: { signedUrl: data.signedUrl, token: data.token, path: data.path },
  };
}

export async function submitClientResponseAction(
  input: unknown,
): Promise<ActionResult<{ submittedAt: string }>> {
  const parsed = clientResponseSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid response.",
    };
  }

  const { token, transactionId, clientNote, clientCategoryHint, receiptStoragePath } =
    parsed.data;

  let safeReceiptPath: string | null = null;
  if (receiptStoragePath) {
    const verified = await verifyActiveTokenAndTransaction(token, transactionId);
    if (!verified.ok) return verified;
    const expectedPrefix = `${verified.data.userId}/${verified.data.batchId}/${transactionId}-`;
    if (
      !receiptStoragePath.startsWith(expectedPrefix) ||
      receiptStoragePath.includes("..")
    ) {
      return {
        ok: false,
        code: "STORAGE_ERROR",
        message: "Receipt path failed security validation.",
      };
    }
    safeReceiptPath = receiptStoragePath;
  }

  const anon = createAnonClient();
  const { error } = await anon.rpc("submit_client_transaction_response", {
    p_token: token,
    p_transaction_id: transactionId,
    p_client_note: clientNote,
    p_client_category_hint: clientCategoryHint || null,
    p_receipt_storage_path: safeReceiptPath,
  });

  if (error) {
    if (error.message.includes("INVALID_OR_EXPIRED_MAGIC_LINK")) {
      return {
        ok: false,
        code: "INVALID_OR_EXPIRED_MAGIC_LINK",
        message: "This Magic Link is invalid or has expired.",
      };
    }
    return { ok: false, code: "DB_ERROR", message: error.message };
  }

  revalidatePath(`/portal/${token}`);
  return { ok: true, data: { submittedAt: new Date().toISOString() } };
}
