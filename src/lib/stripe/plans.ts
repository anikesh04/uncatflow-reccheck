import type { PlanTier, SubscriptionStatus } from "@/types/domain";

export type PaidPlanTier = Exclude<PlanTier, "free">;

/**
 * SCHEMA.md enforces active_clients_limit INTEGER NOT NULL CHECK (>= 1).
 * Never store NULL, 0, or -1 for Unlimited — store 999999 and display "Unlimited".
 */
export const UNLIMITED_CLIENTS_LIMIT = 999999 as const;

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  tagline: string;
  priceDollars: number;
  priceLabel: string;
  pdfPagesLimit: number;
  pdfQuotaLabel: string;
  activeClientsLimit: number;
  clientsQuotaLabel: string;
  features: string[];
  highlighted?: boolean;
}

export const PLAN_CONFIG: Record<PlanTier, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free Trial (Sandbox)",
    tagline: "Evaluate RecCheck and UncatFlow with one live client.",
    priceDollars: 0,
    priceLabel: "$0",
    pdfPagesLimit: 5,
    pdfQuotaLabel: "5 PDF pages (Lifetime)",
    activeClientsLimit: 1,
    clientsQuotaLabel: "1 active client",
    features: [
      "1 active client workspace",
      "5 lifetime PDF sanitizer pages",
      "Unlimited Magic Link Q&A rows for 1 client",
    ],
  },
  solo_19: {
    id: "solo_19",
    name: "Solo Bookkeeper",
    tagline: "Flat-rate workspace for independent freelance bookkeepers.",
    priceDollars: 19,
    priceLabel: "$19/mo",
    pdfPagesLimit: 50,
    pdfQuotaLabel: "50 PDF pages/mo",
    activeClientsLimit: 15,
    clientsQuotaLabel: "15 active clients",
    features: [
      "Up to 15 active clients",
      "50 PDF statement pages per month",
      "Unlimited Magic Links & receipt uploads",
      "QBO (3/4-col) & Xero ledger CSV exports",
    ],
  },
  pro_29: {
    id: "pro_29",
    name: "Firm Flat-Rate",
    tagline: "Unlimited client scale for busy bookkeeping practices.",
    priceDollars: 29,
    priceLabel: "$29/mo",
    pdfPagesLimit: 250,
    pdfQuotaLabel: "250 PDF pages/mo",
    activeClientsLimit: UNLIMITED_CLIENTS_LIMIT,
    clientsQuotaLabel: "Unlimited clients",
    features: [
      "Unlimited active clients",
      "250 PDF statement pages per month",
      "Unlimited Magic Links & receipt uploads",
      "QBO (3/4-col) & Xero ledger CSV exports",
    ],
    highlighted: true,
  },
};

export const PAYWALL_PLANS: readonly PlanDefinition[] = [
  PLAN_CONFIG.solo_19,
  PLAN_CONFIG.pro_29,
];

export function getPlanLimits(plan: PlanTier): {
  pdfPagesLimit: number;
  activeClientsLimit: number;
} {
  const def = PLAN_CONFIG[plan];
  return {
    pdfPagesLimit: def.pdfPagesLimit,
    activeClientsLimit: def.activeClientsLimit,
  };
}

export function isUnlimitedClients(
  plan: PlanTier,
  activeClientsLimit: number,
): boolean {
  return plan === "pro_29" || activeClientsLimit >= UNLIMITED_CLIENTS_LIMIT;
}

export function formatClientsLimitLabel(
  plan: PlanTier,
  activeClientsLimit: number,
): string {
  return isUnlimitedClients(plan, activeClientsLimit)
    ? "Unlimited"
    : String(activeClientsLimit);
}

export function isBillingRestrictedStatus(status: SubscriptionStatus): boolean {
  return status === "past_due" || status === "canceled";
}

export function isPaidPlanTier(value: string | null | undefined): value is PaidPlanTier {
  return value === "solo_19" || value === "pro_29";
}

export function resolvePlanFromPriceId(
  priceId: string | null | undefined,
  priceMap: { solo_19?: string | null; pro_29?: string | null },
): PaidPlanTier | null {
  if (!priceId) return null;
  if (priceMap.solo_19 && priceId === priceMap.solo_19) return "solo_19";
  if (priceMap.pro_29 && priceId === priceMap.pro_29) return "pro_29";
  return null;
}

export function normalizeSubscriptionStatus(
  raw: string | null | undefined,
): SubscriptionStatus {
  switch (raw) {
    case "active":
      return "active";
    case "trialing":
      return "trialing";
    case "past_due":
    case "unpaid":
    case "paused":
      return "past_due";
    case "canceled":
    case "incomplete_expired":
      return "canceled";
    default:
      return "incomplete";
  }
}

export const SUBSCRIPTION_STATUS_LABELS: Record<SubscriptionStatus, string> = {
  active: "Active",
  trialing: "Trialing",
  past_due: "Past Due",
  canceled: "Canceled",
  incomplete: "Incomplete",
};
