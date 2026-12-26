import { prepareBatchUploadAction, processBatchAction } from "@/actions/batches";
import { createClient } from "@/lib/supabase/client";
import {
  ERR_PDF_QUOTA_EXCEEDED,
  type ActionErrorCode,
  type BatchSourceType,
  type StatementBatch,
} from "@/types/domain";

export type UploadOutcome =
  | { ok: true; batch: StatementBatch }
  | { ok: false; message: string; isQuota: boolean; code?: ActionErrorCode };

export async function runBatchUploadWorkflow(params: {
  clientId: string;
  file: File;
  title: string;
  sourceType: BatchSourceType;
  onStage: (stage: string) => void;
}): Promise<UploadOutcome> {
  const { clientId, file, title, sourceType, onStage } = params;

  onStage("Checking quota and preparing secure upload...");
  const prepared = await prepareBatchUploadAction({
    clientId,
    fileName: file.name,
    sourceType,
    fileSizeBytes: file.size,
  });

  if (!prepared.ok) {
    return {
      ok: false,
      message: prepared.message,
      isQuota: prepared.code === ERR_PDF_QUOTA_EXCEEDED,
      code: prepared.code,
    };
  }

  onStage("Uploading file to private storage...");
  try {
    const supabase = createClient();
    const { error: uploadError } = await supabase.storage
      .from("bank-statements")
      .upload(prepared.data.storagePath, file, {
        contentType: prepared.data.contentType,
        upsert: false,
      });

    if (uploadError) {
      return {
        ok: false,
        message: `Storage upload failed: ${uploadError.message}`,
        isQuota: false,
      };
    }
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Upload failed.",
      isQuota: false,
    };
  }

  onStage(
    sourceType === "pdf_statement"
      ? "Counting PDF pages & extracting transactions with Gemini..."
      : "Parsing CSV rows for UncatFlow...",
  );

  const processed = await processBatchAction({
    batchId: prepared.data.batchId,
    clientId,
    title,
    sourceType,
    storagePath: prepared.data.storagePath,
  });

  if (!processed.ok) {
    return {
      ok: false,
      message: processed.message,
      isQuota: processed.code === ERR_PDF_QUOTA_EXCEEDED,
      code: processed.code,
    };
  }

  return { ok: true, batch: processed.data };
}
