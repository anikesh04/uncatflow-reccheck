import "server-only";
import type { ServerSupabaseClient } from "@/lib/queries/client-quota";
import { createClient } from "@/lib/supabase/server";
import type { Transaction } from "@/types/domain";

export const RECEIPT_PREVIEW_TTL_SECONDS = 300;
export const RECEIPT_EXPORT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

/**
 * Batch-generates signed download URLs for receipt files using the
 * authenticated bookkeeper client so the `client-receipts` RLS policy
 * (`(storage.foldername(name))[1] = auth.uid()::text`) is enforced.
 */
export async function getBatchReceiptSignedUrls(
  transactions: Pick<Transaction, "id" | "receipt_storage_path">[],
  expiresInSeconds = RECEIPT_PREVIEW_TTL_SECONDS,
  existingClient?: ServerSupabaseClient,
): Promise<Record<string, string>> {
  const withReceipts = transactions.filter(
    (tx): tx is Pick<Transaction, "id"> & { receipt_storage_path: string } =>
      Boolean(tx.receipt_storage_path?.trim()),
  );

  if (withReceipts.length === 0) {
    return {};
  }

  const supabase = existingClient ?? (await createClient());
  const uniquePaths = Array.from(
    new Set(withReceipts.map((tx) => tx.receipt_storage_path)),
  );

  const { data, error } = await supabase.storage
    .from("client-receipts")
    .createSignedUrls(uniquePaths, expiresInSeconds);

  if (error || !data) {
    console.warn("Failed to create signed receipt URLs:", error?.message);
    return {};
  }

  const urlByPath = new Map<string, string>();
  for (const item of data) {
    if (item.path && item.signedUrl && !item.error) {
      urlByPath.set(item.path, item.signedUrl);
    } else if (item.error) {
      console.warn(
        `Signed URL unavailable for ${item.path ?? "unknown"}: ${item.error}`,
      );
    }
  }

  const result: Record<string, string> = {};
  for (const tx of withReceipts) {
    const signedUrl = urlByPath.get(tx.receipt_storage_path);
    if (signedUrl) {
      result[tx.id] = signedUrl;
    }
  }

  return result;
}
