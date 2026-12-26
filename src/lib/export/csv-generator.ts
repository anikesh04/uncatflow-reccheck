import Papa from "papaparse";
import { z } from "zod";
import { extractReceiptDisplayName } from "@/lib/uncatflow/types";
import type { Transaction, TransactionType } from "@/types/domain";

export const exportFormatSchema = z.enum(["qbo_3col", "qbo_4col", "xero"]);
export type ExportFormat = z.infer<typeof exportFormatSchema>;

export interface ExportFormatOption {
  id: ExportFormat;
  label: string;
  columns: string;
  suffix: string;
}

export const EXPORT_FORMAT_OPTIONS: readonly ExportFormatOption[] = [
  {
    id: "qbo_3col",
    label: "QuickBooks Online (3-Column)",
    columns: "Date, Description, Amount",
    suffix: "qbo-3col",
  },
  {
    id: "qbo_4col",
    label: "QuickBooks Online (4-Column)",
    columns: "Date, Description, Credit, Debit",
    suffix: "qbo-4col",
  },
  {
    id: "xero",
    label: "Xero Bank Statement",
    columns: "*Date, *Amount, Payee, Description, Reference",
    suffix: "xero",
  },
] as const;

const FORMULA_INJECTION_REGEX = /^[\s]*[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) and strips line breaks
 * on text cells only. Never apply to numeric Amount/Credit/Debit columns.
 */
export function sanitizeCsvText(raw: string | null | undefined): string {
  if (!raw) return "";
  const cleaned = raw.replace(/\r?\n/g, " ").trim();
  if (!cleaned) return "";
  return FORMULA_INJECTION_REGEX.test(cleaned) ? `'${cleaned}` : cleaned;
}

/** Formats non-negative integer cents as "1234.56" using pure integer math. */
export function formatAbsCentsDecimal(amountCents: number): string {
  const safe = Math.abs(Math.trunc(amountCents));
  const dollars = Math.floor(safe / 100);
  const cents = String(safe % 100).padStart(2, "0");
  return `${dollars}.${cents}`;
}

/** Formats integer cents as signed decimal: debits negative, credits positive. */
export function formatSignedCentsDecimal(
  amountCents: number,
  txType: TransactionType,
): string {
  const safe = Math.abs(Math.trunc(amountCents));
  if (safe === 0) return "0.00";
  const absFormatted = formatAbsCentsDecimal(safe);
  return txType === "debit" ? `-${absFormatted}` : absFormatted;
}

function buildMemoParts(
  tx: Transaction,
  receiptUrl: string | undefined,
  includeReceiptUrlInMemo: boolean,
) {
  const category =
    tx.final_category?.trim() || tx.client_category_hint?.trim() || null;
  const note = tx.client_note?.trim() || null;
  const receiptName = extractReceiptDisplayName(
    tx.receipt_storage_path,
    tx.id,
  );

  const parts: string[] = [tx.raw_description.replace(/\r?\n/g, " ").trim()];
  if (category) parts.push(`Category: ${category}`);
  if (note) parts.push(`Note: ${note}`);
  if (receiptName) {
    parts.push(
      includeReceiptUrlInMemo && receiptUrl
        ? `Receipt: ${receiptName} (${receiptUrl})`
        : `Receipt: ${receiptName}`,
    );
  }

  return {
    description: sanitizeCsvText(parts.join(" | ")),
    receiptName,
    receiptUrl: receiptUrl ?? null,
  };
}

export function generateBatchCsv(
  transactions: Transaction[],
  format: ExportFormat,
  receiptUrls: Record<string, string> = {},
): string {
  if (format === "qbo_3col") {
    const rows = transactions.map((tx) => {
      const { description } = buildMemoParts(tx, receiptUrls[tx.id], true);
      return {
        Date: tx.tx_date,
        Description: description,
        Amount: formatSignedCentsDecimal(tx.amount_cents, tx.tx_type),
      };
    });
    return Papa.unparse(rows, {
      columns: ["Date", "Description", "Amount"],
      header: true,
    });
  }

  if (format === "qbo_4col") {
    const rows = transactions.map((tx) => {
      const { description } = buildMemoParts(tx, receiptUrls[tx.id], true);
      const absAmount = formatAbsCentsDecimal(tx.amount_cents);
      return {
        Date: tx.tx_date,
        Description: description,
        Credit: tx.tx_type === "credit" ? absAmount : "",
        Debit: tx.tx_type === "debit" ? absAmount : "",
      };
    });
    return Papa.unparse(rows, {
      columns: ["Date", "Description", "Credit", "Debit"],
      header: true,
    });
  }

  // Xero Bank Statement Import
  const rows = transactions.map((tx) => {
    const { description, receiptName, receiptUrl } = buildMemoParts(
      tx,
      receiptUrls[tx.id],
      false,
    );
    const payee = sanitizeCsvText(tx.clean_payee?.trim() || tx.raw_description);
    const referenceRaw = receiptName
      ? receiptUrl
        ? `${receiptName} | ${receiptUrl}`
        : receiptName
      : "";
    return {
      "*Date": tx.tx_date,
      "*Amount": formatSignedCentsDecimal(tx.amount_cents, tx.tx_type),
      Payee: payee,
      Description: description,
      Reference: sanitizeCsvText(referenceRaw),
    };
  });

  return Papa.unparse(rows, {
    columns: ["*Date", "*Amount", "Payee", "Description", "Reference"],
    header: true,
  });
}

export function buildExportFileName(
  batchTitle: string,
  format: ExportFormat,
): string {
  const slug =
    batchTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "reconciled-batch";
  const option = EXPORT_FORMAT_OPTIONS.find((item) => item.id === format);
  return `${slug}-${option?.suffix ?? format}.csv`;
}
