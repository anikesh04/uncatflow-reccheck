import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ServerSupabaseClient } from "@/lib/queries/client-quota";
import { ERR_PDF_QUOTA_EXCEEDED, type ActionResult } from "@/types/domain";

export interface PdfQuotaStatus {
  used: number;
  limit: number;
  remaining: number;
}

export async function checkPdfQuota(
  supabase: ServerSupabaseClient,
  userId: string,
  uploadPages: number,
): Promise<ActionResult<PdfQuotaStatus>> {
  const { data, error } = await supabase
    .from("usage_credits")
    .select("pdf_pages_used, pdf_pages_limit")
    .eq("user_id", userId)
    .single();

  if (error || !data) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: "Unable to verify PDF page quota. Please try again.",
    };
  }

  const used = data.pdf_pages_used;
  const limit = data.pdf_pages_limit;
  const remaining = Math.max(0, limit - used);

  if (used + uploadPages > limit) {
    return {
      ok: false,
      code: ERR_PDF_QUOTA_EXCEEDED,
      message: `PDF quota exceeded: this file requires ${uploadPages} page${uploadPages === 1 ? "" : "s"}, but you only have ${remaining} of ${limit} page${limit === 1 ? "" : "s"} remaining (${used}/${limit} used). Upgrade your plan to process more PDF statements.`,
    };
  }

  return { ok: true, data: { used, limit, remaining } };
}

/**
 * Increments usage_credits.pdf_pages_used using the service-role client
 * ONLY after successful extraction and database persistence.
 */
export async function incrementPdfPagesUsed(
  userId: string,
  pagesToAdd: number,
): Promise<void> {
  if (pagesToAdd <= 0) return;

  const admin = createAdminClient();
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const { data: currentRow, error: readError } = await admin
      .from("usage_credits")
      .select("pdf_pages_used")
      .eq("user_id", userId)
      .single();

    if (readError || !currentRow) {
      throw new Error(
        `Failed to read usage_credits for quota update: ${readError?.message ?? "Missing row."}`,
      );
    }

    const nextUsed = currentRow.pdf_pages_used + pagesToAdd;
    const { data: updatedRows, error: updateError } = await admin
      .from("usage_credits")
      .update({
        pdf_pages_used: nextUsed,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("pdf_pages_used", currentRow.pdf_pages_used)
      .select("pdf_pages_used");

    if (updateError) {
      throw new Error(
        `Failed to increment pdf_pages_used: ${updateError.message}`,
      );
    }

    if (updatedRows && updatedRows.length > 0) {
      return;
    }
  }

  throw new Error(
    "Unable to increment PDF page quota due to concurrent updates.",
  );
}
