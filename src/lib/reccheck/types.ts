import { z } from "zod";
import type { BatchSourceType, TransactionType } from "@/types/domain";

export const MAX_STATEMENT_FILE_BYTES = 20 * 1024 * 1024; // 20 MB per SCHEMA.md

export const batchSourceTypeSchema = z.enum(["pdf_statement", "uncat_csv"]);

export const prepareBatchUploadSchema = z.object({
  clientId: z.string().uuid("Invalid client identifier."),
  fileName: z.string().trim().min(1, "File name is required.").max(255),
  sourceType: batchSourceTypeSchema,
  fileSizeBytes: z
    .number()
    .int()
    .positive("File appears to be empty.")
    .max(MAX_STATEMENT_FILE_BYTES, "File exceeds the 20 MB upload limit."),
});

export const processBatchSchema = z.object({
  batchId: z.string().uuid("Invalid batch identifier."),
  clientId: z.string().uuid("Invalid client identifier."),
  title: z
    .string()
    .trim()
    .min(2, "Batch title must be at least 2 characters.")
    .max(140, "Batch title must be under 140 characters."),
  sourceType: batchSourceTypeSchema,
  storagePath: z.string().trim().min(1, "Storage file path is required."),
});

export const updateBatchBalancesSchema = z.object({
  batchId: z.string().uuid("Invalid batch identifier."),
  title: z.string().trim().min(2).max(140).optional(),
  openingBalanceCents: z.number().int().safe("Opening balance is out of range.").optional(),
  closingBalanceCents: z.number().int().safe("Closing balance is out of range.").optional(),
});

export const updateTransactionSchema = z.object({
  transactionId: z.string().uuid("Invalid transaction identifier."),
  txDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.")
    .optional(),
  rawDescription: z
    .string()
    .trim()
    .min(1, "Description cannot be empty.")
    .max(500, "Description must be under 500 characters.")
    .optional(),
  txType: z.enum(["debit", "credit"]).optional(),
  amountCents: z
    .number()
    .int()
    .min(0, "Amount must be $0.00 or greater.")
    .safe("Amount is out of range.")
    .optional(),
});

export const addTransactionSchema = z.object({
  batchId: z.string().uuid("Invalid batch identifier."),
  txDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format."),
  rawDescription: z
    .string()
    .trim()
    .min(1, "Description is required.")
    .max(500, "Description must be under 500 characters."),
  txType: z.enum(["debit", "credit"]),
  amountCents: z
    .number()
    .int()
    .min(0, "Amount must be $0.00 or greater.")
    .safe("Amount is out of range."),
});

export const geminiTransactionSchema = z.object({
  tx_date: z.string().min(1),
  raw_description: z.string().min(1),
  tx_type: z.enum(["debit", "credit"]),
  amount: z.number().finite(),
  is_math_anomaly: z.boolean().default(false),
  anomaly_reason: z.string().nullable().optional(),
});

export const geminiStatementResponseSchema = z.object({
  statement_type: z.enum(["bank", "credit_card"]),
  opening_balance: z.number().finite(),
  closing_balance: z.number().finite(),
  transactions: z.array(geminiTransactionSchema),
});

export interface ParsedTransactionDraft {
  row_index: number;
  tx_date: string;
  raw_description: string;
  clean_payee: string | null;
  tx_type: TransactionType;
  amount_cents: number;
  is_math_anomaly: boolean;
  anomaly_reason: string | null;
  needs_client_input: boolean;
}

export interface ParsedStatementResult {
  sourceType: BatchSourceType;
  statementType: "bank" | "credit_card" | "csv";
  openingBalanceCents: number;
  closingBalanceCents: number;
  totalCreditsCents: number;
  totalDebitsCents: number;
  transactions: ParsedTransactionDraft[];
}
