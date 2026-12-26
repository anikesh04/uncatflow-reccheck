import { z } from "zod";
import type { StatementBatch, Transaction } from "@/types/domain";

export const OWNERS_DRAW_CATEGORY =
  "Owner's Draw / Personal Distribution" as const;

export const updateFinalCategorySchema = z.object({
  transactionId: z.string().uuid("Invalid transaction identifier."),
  finalCategory: z
    .string()
    .trim()
    .max(120, "Category must be under 120 characters.")
    .nullable(),
});

export const applyOwnersDrawSweepSchema = z.object({
  batchId: z.string().uuid("Invalid batch identifier."),
});

export const markBatchCompletedSchema = z.object({
  batchId: z.string().uuid("Invalid batch identifier."),
  completed: z.boolean(),
});

export interface ReviewCategoryResult {
  transaction: Transaction;
}

export interface OwnersDrawSweepResult {
  batch: StatementBatch;
  updatedTransactions: Transaction[];
  updatedCount: number;
}

export interface MarkBatchCompletedResult {
  batch: StatementBatch;
}

export interface RefreshReceiptUrlResult {
  transactionId: string;
  signedUrl: string;
}

export type QaReviewStatus = "owners_draw" | "answered" | "pending";

export function getQaReviewStatus(tx: Transaction): QaReviewStatus {
  if (tx.auto_classified_owners_draw) return "owners_draw";
  if (tx.client_responded_at) return "answered";
  return "pending";
}

export function isReceiptImagePath(storagePath: string | null): boolean {
  if (!storagePath) return false;
  return /\.(jpe?g|png|webp)$/i.test(storagePath);
}

export function isReceiptPdfPath(storagePath: string | null): boolean {
  if (!storagePath) return false;
  return /\.pdf$/i.test(storagePath);
}
