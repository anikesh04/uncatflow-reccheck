import { createReceiptUploadUrlAction } from "@/actions/portal";
import { createClient } from "@/lib/supabase/client";
import {
  MAX_RECEIPT_FILE_BYTES,
  resolveReceiptMimeType,
} from "@/lib/uncatflow/types";

export type ReceiptUploadOutcome =
  | { ok: true; storagePath: string }
  | { ok: false; message: string };

export async function uploadClientReceipt(params: {
  magicToken: string;
  transactionId: string;
  file: File;
}): Promise<ReceiptUploadOutcome> {
  const { magicToken, transactionId, file } = params;

  if (file.size <= 0) {
    return { ok: false, message: "Selected file is empty." };
  }
  if (file.size > MAX_RECEIPT_FILE_BYTES) {
    return { ok: false, message: "Receipt must be 10 MB or smaller." };
  }

  const mimeType = resolveReceiptMimeType(file.name, file.type);
  if (!mimeType) {
    return {
      ok: false,
      message: "Upload a JPG, PNG, WebP image or PDF receipt.",
    };
  }

  const signed = await createReceiptUploadUrlAction({
    token: magicToken,
    transactionId,
    fileName: file.name,
    contentType: mimeType,
    fileSizeBytes: file.size,
  });

  if (!signed.ok) {
    return { ok: false, message: signed.message };
  }

  try {
    const supabase = createClient();
    const { data, error } = await supabase.storage
      .from("client-receipts")
      .uploadToSignedUrl(signed.data.path, signed.data.token, file, {
        contentType: mimeType,
        upsert: true,
      });

    if (error || !data) {
      return {
        ok: false,
        message: error?.message ?? "Receipt upload failed. Please try again.",
      };
    }

    return { ok: true, storagePath: data.path || signed.data.path };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Receipt upload failed.",
    };
  }
}
