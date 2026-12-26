import { z } from "zod";
import type { StatementBatch, TransactionType } from "@/types/domain";

export const CLIENT_CATEGORY_HINTS = [
  "Office Supplies",
  "Software & Subscriptions",
  "Meals & Travel",
  "Contractors",
  "Equipment",
  "Personal / Owner's Draw",
  "Other",
] as const;

export type ClientCategoryHint = (typeof CLIENT_CATEGORY_HINTS)[number];

export const MAX_RECEIPT_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per SCHEMA.md

export const ALLOWED_RECEIPT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export type AllowedReceiptMimeType = (typeof ALLOWED_RECEIPT_MIME_TYPES)[number];

const EXTENSION_MIME_MAP: Record<string, AllowedReceiptMimeType> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

export function resolveReceiptMimeType(
  fileName: string,
  reportedMime: string,
): AllowedReceiptMimeType | null {
  const normalized = reportedMime.trim().toLowerCase();
  if (
    (ALLOWED_RECEIPT_MIME_TYPES as readonly string[]).includes(normalized)
  ) {
    return normalized as AllowedReceiptMimeType;
  }
  const ext = fileName.trim().toLowerCase().split(".").pop() ?? "";
  return EXTENSION_MIME_MAP[ext] ?? null;
}

export function sanitizeReceiptFileName(fileName: string): string {
  const base = fileName.replace(/^.*[\\/]/, "").trim();
  const safe = base.replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "");
  if (!safe) return "receipt";
  if (safe.length <= 80) return safe;
  const dotIdx = safe.lastIndexOf(".");
  if (dotIdx > 0 && safe.length - dotIdx <= 6) {
    const ext = safe.slice(dotIdx);
    return `${safe.slice(0, 80 - ext.length)}${ext}`;
  }
  return safe.slice(0, 80);
}

/**
 * Exact RLS storage path convention for `client-receipts`:
 * `${user_id}/${batch_id}/${transaction_id}-${sanitized_filename}`
 */
export function buildReceiptStoragePath(
  userId: string,
  batchId: string,
  transactionId: string,
  fileName: string,
): string {
  const safeName = sanitizeReceiptFileName(fileName);
  return `${userId}/${batchId}/${transactionId}-${safeName}`;
}

export function extractReceiptDisplayName(
  storagePath: string | null,
  transactionId: string,
): string | null {
  if (!storagePath) return null;
  const segments = storagePath.split("/");
  const fileName = segments[segments.length - 1] ?? "";
  const prefix = `${transactionId}-`;
  return fileName.startsWith(prefix) ? fileName.slice(prefix.length) : fileName;
}

export function isValidIsoTimestamp(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

export const toggleNeedsClientInputSchema = z.object({
  transactionId: z.string().uuid("Invalid transaction identifier."),
  needsClientInput: z.boolean(),
});

export const sendMagicLinkSchema = z.object({
  batchId: z.string().uuid("Invalid batch identifier."),
  ownersDrawDeadlineAt: z
    .string()
    .trim()
    .min(1, "Owner's Draw deadline is required.")
    .refine(isValidIsoTimestamp, "Enter a valid deadline date and time."),
  autoClassifyOwnersDraw: z.boolean(),
  regenerateToken: z.boolean().optional().default(false),
  extendExpiry: z.boolean().optional().default(false),
});

export const receiptUploadRequestSchema = z.object({
  token: z.string().trim().min(8, "Invalid magic link token.").max(200),
  transactionId: z.string().uuid("Invalid transaction identifier."),
  fileName: z.string().trim().min(1, "Receipt file name is required.").max(255),
  contentType: z.string().trim().max(100),
  fileSizeBytes: z
    .number()
    .int()
    .positive("Receipt file appears to be empty.")
    .max(MAX_RECEIPT_FILE_BYTES, "Receipt exceeds the 10 MB size limit."),
});

export const clientResponseSchema = z.object({
  token: z.string().trim().min(8, "Invalid magic link token.").max(200),
  transactionId: z.string().uuid("Invalid transaction identifier."),
  clientNote: z
    .string()
    .trim()
    .min(2, "Please add a short business purpose or vendor note.")
    .max(1000, "Note must be under 1,000 characters."),
  clientCategoryHint: z
    .union([z.enum(CLIENT_CATEGORY_HINTS), z.literal(""), z.null()])
    .optional(),
  receiptStoragePath: z.string().trim().max(500).nullable().optional(),
});

export interface MagicLinkBatchPayload {
  id: string;
  title: string;
  owners_draw_deadline_at: string;
  auto_classify_owners_draw: boolean;
  magic_link_expires_at: string;
  client_name: string;
  firm_name: string | null;
  default_tax_nudge_text: string;
}

export interface MagicLinkTransaction {
  id: string;
  tx_date: string;
  raw_description: string;
  tx_type: TransactionType;
  amount_cents: number;
  client_note: string | null;
  client_category_hint: string | null;
  receipt_storage_path: string | null;
  client_responded_at: string | null;
  auto_classified_owners_draw: boolean;
}

export interface MagicLinkPayload {
  batch: MagicLinkBatchPayload;
  transactions: MagicLinkTransaction[];
}

export interface MagicLinkDispatchResult {
  batch: StatementBatch;
  magicLinkUrl: string;
  emailSent: boolean;
  emailWarning: string | null;
}

export interface SignedReceiptUploadResult {
  signedUrl: string;
  token: string;
  path: string;
}
