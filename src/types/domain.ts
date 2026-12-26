import type { Database, DatabaseEnums } from "./database.types";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Subscription = Database["public"]["Tables"]["subscriptions"]["Row"];
export type UsageCredits = Database["public"]["Tables"]["usage_credits"]["Row"];
export type Client = Database["public"]["Tables"]["clients"]["Row"];
export type StatementBatch =
  Database["public"]["Tables"]["statement_batches"]["Row"];
export type Transaction = Database["public"]["Tables"]["transactions"]["Row"];

export type PlanTier = DatabaseEnums["plan_tier"];
export type SubscriptionStatus = DatabaseEnums["subscription_status"];

export const ERR_CLIENT_LIMIT_REACHED = "ERR_CLIENT_LIMIT_REACHED" as const;
export const ERR_PDF_QUOTA_EXCEEDED = "ERR_PDF_QUOTA_EXCEEDED" as const;
export const ERR_BILLING_INACTIVE = "ERR_BILLING_INACTIVE" as const;

export type ActionErrorCode =
  | typeof ERR_CLIENT_LIMIT_REACHED
  | typeof ERR_PDF_QUOTA_EXCEEDED
  | typeof ERR_BILLING_INACTIVE
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "INVALID_OR_EXPIRED_MAGIC_LINK"
  | "VALIDATION_ERROR"
  | "CONFIG_ERROR"
  | "NOT_FOUND"
  | "STORAGE_ERROR"
  | "EXTRACTION_ERROR"
  | "DB_ERROR";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: ActionErrorCode; message: string };

export interface QuotaSummary {
  plan: PlanTier;
  subscriptionStatus: SubscriptionStatus;
  pdfPagesUsed: number;
  pdfPagesLimit: number;
  activeClientsCount: number;
  activeClientsLimit: number;
  isUnlimitedClients: boolean;
  hasStripeCustomer: boolean;
}

export interface DashboardContextData {
  profile: Profile;
  subscription: Subscription;
  usageCredits: UsageCredits;
  clients: Client[];
  batches: StatementBatch[];
  quota: QuotaSummary;
}

export interface ReconciliationPayload {
  batch: StatementBatch;
  client: Client;
  transactions: Transaction[];
  quota: QuotaSummary;
}

export interface BatchMutationResult {
  batch: StatementBatch;
  transaction?: Transaction;
  deletedTransactionId?: string;
}

export type BatchSourceType = DatabaseEnums["batch_source_type"];
export type BatchStatus = DatabaseEnums["batch_status"];
export type TransactionType = DatabaseEnums["transaction_type"];

export const PLAN_LABELS: Record<PlanTier, string> = {
  free: "Free Trial",
  solo_19: "Solo ($19/mo)",
  pro_29: "Firm ($29/mo)",
};
