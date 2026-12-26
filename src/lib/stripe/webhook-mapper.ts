import {
  getPlanLimits,
  isPaidPlanTier,
  normalizeSubscriptionStatus,
  resolvePlanFromPriceId,
  type PaidPlanTier,
} from "@/lib/stripe/plans";
import type { Database } from "@/types/database.types";
import type { PlanTier } from "@/types/domain";

export type SubscriptionUpdatePatch =
  Database["public"]["Tables"]["subscriptions"]["Update"];
export type UsageCreditsUpdatePatch =
  Database["public"]["Tables"]["usage_credits"]["Update"];

export interface StripePriceMap {
  solo_19?: string | null;
  pro_29?: string | null;
}

export interface StripeSubscriptionLike {
  id: string;
  customer: string | { id: string } | null;
  status: string;
  cancel_at_period_end?: boolean;
  metadata?: Record<string, string | undefined> | null;
  current_period_start?: number | null;
  current_period_end?: number | null;
  items?: {
    data?: Array<{
      price?: { id?: string | null } | null;
      current_period_start?: number | null;
      current_period_end?: number | null;
    }>;
  };
}

export interface StripeInvoiceLike {
  id?: string;
  billing_reason?: string | null;
  customer?: string | { id: string } | null;
  subscription?: string | { id: string } | null;
  parent?: {
    subscription_details?: {
      subscription?: string | { id: string } | null;
    } | null;
  } | null;
  period_start?: number | null;
  period_end?: number | null;
  lines?: { data?: Array<{ period?: { start?: number | null; end?: number | null } | null }> };
}

export function extractStripeId(
  value: string | { id: string } | null | undefined,
): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id || null;
}

export function unixSecondsToIso(seconds: number | null | undefined): string | null {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) return null;
  return new Date(seconds * 1000).toISOString();
}

export function extractSubscriptionPeriod(sub: StripeSubscriptionLike) {
  const firstItem = sub.items?.data?.[0];
  return {
    periodStart: unixSecondsToIso(firstItem?.current_period_start ?? sub.current_period_start),
    periodEnd: unixSecondsToIso(firstItem?.current_period_end ?? sub.current_period_end),
  };
}

export function resolvePlanFromSubscription(
  sub: StripeSubscriptionLike,
  priceMap: StripePriceMap,
  metadataPlanOverride?: string | null,
): PaidPlanTier | null {
  const fromPrice = resolvePlanFromPriceId(sub.items?.data?.[0]?.price?.id ?? null, priceMap);
  if (fromPrice) return fromPrice;
  if (isPaidPlanTier(metadataPlanOverride)) return metadataPlanOverride;
  if (isPaidPlanTier(sub.metadata?.plan)) return sub.metadata.plan;
  return null;
}

export function mapSubscriptionLifecycleUpdate(params: {
  subscription: StripeSubscriptionLike;
  priceMap: StripePriceMap;
  metadataPlanOverride?: string | null;
  nowIso?: string;
}): {
  plan: PlanTier | null;
  subscriptionPatch: SubscriptionUpdatePatch;
  usagePatch: UsageCreditsUpdatePatch | null;
} {
  const { subscription, priceMap, metadataPlanOverride } = params;
  const nowIso = params.nowIso ?? new Date().toISOString();
  const plan = resolvePlanFromSubscription(subscription, priceMap, metadataPlanOverride);
  const { periodStart, periodEnd } = extractSubscriptionPeriod(subscription);

  const subscriptionPatch: SubscriptionUpdatePatch = {
    stripe_customer_id: extractStripeId(subscription.customer),
    stripe_subscription_id: subscription.id,
    stripe_price_id: subscription.items?.data?.[0]?.price?.id ?? null,
    status: normalizeSubscriptionStatus(subscription.status),
    cancel_at_period_end: Boolean(subscription.cancel_at_period_end),
    updated_at: nowIso,
    ...(plan ? { plan } : {}),
    ...(periodStart ? { current_period_start: periodStart } : {}),
    ...(periodEnd ? { current_period_end: periodEnd } : {}),
  };

  const usagePatch: UsageCreditsUpdatePatch | null = plan
    ? {
        pdf_pages_limit: getPlanLimits(plan).pdfPagesLimit,
        active_clients_limit: getPlanLimits(plan).activeClientsLimit,
        updated_at: nowIso,
        ...(periodStart ? { period_start: periodStart } : {}),
        ...(periodEnd ? { period_end: periodEnd } : {}),
      }
    : null;

  return { plan, subscriptionPatch, usagePatch };
}

export function extractInvoiceSubscriptionId(invoice: StripeInvoiceLike): string | null {
  return (
    extractStripeId(invoice.subscription) ??
    extractStripeId(invoice.parent?.subscription_details?.subscription)
  );
}

export function mapInvoiceSucceededReset(
  invoice: StripeInvoiceLike,
  nowIso: string = new Date().toISOString(),
): UsageCreditsUpdatePatch | null {
  if (invoice.billing_reason !== "subscription_cycle") return null;
  const linePeriod = invoice.lines?.data?.[0]?.period;
  const periodStart = unixSecondsToIso(linePeriod?.start ?? invoice.period_start);
  const periodEnd = unixSecondsToIso(linePeriod?.end ?? invoice.period_end);

  return {
    pdf_pages_used: 0,
    updated_at: nowIso,
    ...(periodStart ? { period_start: periodStart } : {}),
    ...(periodEnd ? { period_end: periodEnd } : {}),
  };
}

export function mapInvoiceFailedPatch(
  nowIso: string = new Date().toISOString(),
): SubscriptionUpdatePatch {
  return { status: "past_due", updated_at: nowIso };
}

export function mapSubscriptionDeletedPatch(
  nowIso: string = new Date().toISOString(),
): {
  subscriptionPatch: SubscriptionUpdatePatch;
  usagePatch: UsageCreditsUpdatePatch;
} {
  const freeLimits = getPlanLimits("free");
  return {
    subscriptionPatch: {
      status: "canceled",
      plan: "free",
      cancel_at_period_end: false,
      updated_at: nowIso,
    },
    usagePatch: {
      pdf_pages_limit: freeLimits.pdfPagesLimit,
      active_clients_limit: freeLimits.activeClientsLimit,
      updated_at: nowIso,
    },
  };
}
