import "server-only";
import { syncBatchReconciliationStatus } from "@/actions/batch-helpers";
import type { ServerSupabaseClient } from "@/lib/queries/client-quota";
import { checkPdfQuota, incrementPdfPagesUsed } from "@/lib/queries/pdf-quota";
import {
  countPdfPages,
  extractPdfStatement,
  parseUncatCsv,
  type ParsedStatementResult,
} from "@/lib/reccheck/parser";
import type { ActionResult, BatchSourceType, StatementBatch } from "@/types/domain";

export interface IngestBatchParams {
  supabase: ServerSupabaseClient;
  userId: string;
  batchId: string;
  clientId: string;
  title: string;
  sourceType: BatchSourceType;
  storagePath: string;
}

export async function ingestUploadedBatch(
  params: IngestBatchParams,
): Promise<ActionResult<StatementBatch>> {
  const { supabase, userId, batchId, clientId, title, sourceType, storagePath } =
    params;

  const cleanupFile = async () => {
    await supabase.storage.from("bank-statements").remove([storagePath]);
  };

  const { data: fileBlob, error: downloadError } = await supabase.storage
    .from("bank-statements")
    .download(storagePath);

  if (downloadError || !fileBlob) {
    return {
      ok: false,
      code: "STORAGE_ERROR",
      message: downloadError?.message ?? "Failed to read uploaded file.",
    };
  }

  const bytes = new Uint8Array(await fileBlob.arrayBuffer());
  let pdfPageCount = 0;
  let extracted: ParsedStatementResult;

  if (sourceType === "pdf_statement") {
    try {
      pdfPageCount = await countPdfPages(bytes);
    } catch (err) {
      await cleanupFile();
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: err instanceof Error ? err.message : "Invalid PDF file.",
      };
    }

    const quotaCheck = await checkPdfQuota(supabase, userId, pdfPageCount);
    if (!quotaCheck.ok) {
      await cleanupFile();
      return quotaCheck;
    }

    try {
      extracted = await extractPdfStatement(bytes);
    } catch (err) {
      await cleanupFile();
      return {
        ok: false,
        code: "EXTRACTION_ERROR",
        message: err instanceof Error ? err.message : "PDF extraction failed.",
      };
    }
  } else {
    try {
      extracted = parseUncatCsv(new TextDecoder("utf-8").decode(bytes));
    } catch (err) {
      await cleanupFile();
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: err instanceof Error ? err.message : "Failed to parse CSV.",
      };
    }
  }

  const { error: batchInsertError } = await supabase
    .from("statement_batches")
    .insert({
      id: batchId,
      user_id: userId,
      client_id: clientId,
      title,
      source_type: sourceType,
      storage_file_path: storagePath,
      pdf_page_count: pdfPageCount,
      opening_balance_cents: extracted.openingBalanceCents,
      closing_balance_cents: extracted.closingBalanceCents,
      status: "draft",
    });

  if (batchInsertError) {
    await cleanupFile();
    return { ok: false, code: "DB_ERROR", message: batchInsertError.message };
  }

  if (extracted.transactions.length > 0) {
    const rows = extracted.transactions.map((tx) => ({
      batch_id: batchId,
      user_id: userId,
      ...tx,
    }));
    const { error: txError } = await supabase.from("transactions").insert(rows);
    if (txError) {
      await supabase
        .from("statement_batches")
        .delete()
        .eq("id", batchId)
        .eq("user_id", userId);
      await cleanupFile();
      return {
        ok: false,
        code: "DB_ERROR",
        message: `Failed to save extracted rows: ${txError.message}`,
      };
    }
  }

  const synced = await syncBatchReconciliationStatus(supabase, userId, batchId);
  if (!synced.ok) return synced;

  if (sourceType === "pdf_statement") {
    try {
      await incrementPdfPagesUsed(userId, pdfPageCount);
    } catch (err) {
      return {
        ok: false,
        code: "DB_ERROR",
        message:
          err instanceof Error
            ? `Batch saved, but quota update failed: ${err.message}`
            : "Batch saved, but quota update failed.",
      };
    }
  }

  return { ok: true, data: synced.data };
}
