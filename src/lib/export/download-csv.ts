import type { ExportFormat } from "@/lib/export/csv-generator";
import { ERR_BILLING_INACTIVE, type ActionErrorCode } from "@/types/domain";

const getFileName = (header: string | null, fallback: string) =>
  header?.match(/filename="?([^";]+)"?/i)?.[1] ?? fallback;

export type DownloadBatchCsvResult =
  | { ok: true; fileName: string }
  | { ok: false; code?: ActionErrorCode; message: string };

export async function downloadBatchCsv(
  batchId: string,
  format: ExportFormat,
): Promise<DownloadBatchCsvResult> {
  try {
    const response = await fetch(
      `/api/batches/${batchId}/export?format=${format}`,
      { method: "GET", cache: "no-store" },
    );

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        error?: string;
        message?: string;
      } | null;
      const code =
        response.status === 402 || body?.error === ERR_BILLING_INACTIVE
          ? ERR_BILLING_INACTIVE
          : undefined;
      return {
        ok: false,
        code,
        message: body?.message ?? "CSV export failed.",
      };
    }

    const blob = await response.blob();
    const fileName = getFileName(
      response.headers.get("Content-Disposition"),
      `${batchId}-${format}.csv`,
    );
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);

    return { ok: true, fileName };
  } catch {
    return { ok: false, message: "Network error while exporting CSV." };
  }
}
