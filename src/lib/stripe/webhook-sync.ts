import "server-only";
import type Stripe from "stripe";
import { getStripePriceMap } from "@/lib/stripe/client";
import {
  extractInvoiceSubscriptionId,
  extractStripeId,
  mapInvoiceFailedPatch,
  mapInvoiceSucceededReset,
  mapSubscriptionDeletedPatch,
  mapSubscriptionLifecycleUpdate,
  type StripeInvoiceLike,
  type StripeSubscriptionLike,
} from "@/lib/stripe/webhook-mapper";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database.types";

type AdminClient = ReturnType<typeof createAdminClient>;

export async function recordWebhookEventOnce(
  admin: AdminClient,
  event: Stripe.Event,
): Promise<"inserted" | "duplicate"> {
  const { error } = await admin.from("webhook_events").insert({
    provider: "stripe",
    event_id: event.id,
    event_type: event.type,
    payload: event as unknown as Json,
  });
  if (!error) return "inserted";
  if (error.code === "23505") return "duplicate";
  throw new Error(`Failed to record Stripe webhook event: ${error.message}`);
}

export async function removeFailedWebhookEvent(
  admin: AdminClient,
  eventId: string,
): Promise<void> {
  await admin.from("webhook_events").delete().eq("event_id", eventId);
}

async function resolveUserId(
  admin: AdminClient,
  hints: { metadataUserId?: string | null; subscriptionId?: string | null; customerId?: string | null },
): Promise<string | null> {
  if (hints.metadataUserId?.trim()) return hints.metadataUserId.trim();
  if (hints.subscriptionId) {
    const { data } = await admin
      .from("subscriptions")
      .select("user_id")
      .eq("stripe_subscription_id", hints.subscriptionId)
      .maybeSingle();
    if (data?.user_id) return data.user_id;
  }
  if (hints.customerId) {
    const { data } = await admin
      .from("subscriptions")
      .select("user_id")
      .eq("stripe_customer_id", hints.customerId)
      .maybeSingle();
    if (data?.user_id) return data.user_id;
  }
  return null;
}

async function syncSubscriptionObject(
  admin: AdminClient,
  subscription: StripeSubscriptionLike,
  hints?: { metadataUserId?: string | null; metadataPlan?: string | null },
): Promise<void> {
  const userId = await resolveUserId(admin, {
    metadataUserId: hints?.metadataUserId ?? subscription.metadata?.user_id,
    subscriptionId: subscription.id,
    customerId: extractStripeId(subscription.customer),
  });
  if (!userId) {
    throw new Error(`Unable to resolve user_id for Stripe subscription ${subscription.id}.`);
  }

  const mapped = mapSubscriptionLifecycleUpdate({
    subscription,
    priceMap: getStripePriceMap(),
    metadataPlanOverride: hints?.metadataPlan,
  });
  const { error: subError } = await admin
    .from("subscriptions")
    .update(mapped.subscriptionPatch)
    .eq("user_id", userId);
  if (subError) throw new Error(`Failed to update subscription: ${subError.message}`);

  if (mapped.usagePatch) {
    const { error: usageError } = await admin
      .from("usage_credits")
      .update(mapped.usagePatch)
      .eq("user_id", userId);
    if (usageError) throw new Error(`Failed to update usage_credits: ${usageError.message}`);
  }
}

export async function processStripeWebhookEvent(
  admin: AdminClient,
  stripe: Stripe,
  event: Stripe.Event,
): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== "subscription") return;
      const subscriptionId = extractStripeId(session.subscription);
      if (!subscriptionId) return;
      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      await syncSubscriptionObject(admin, subscription as unknown as StripeSubscriptionLike, {
        metadataUserId: session.metadata?.user_id ?? session.client_reference_id,
        metadataPlan: session.metadata?.plan,
      });
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      await syncSubscriptionObject(admin, event.data.object as unknown as StripeSubscriptionLike);
      return;
    }
    case "invoice.payment_succeeded": {
      const invoice = event.data.object as unknown as StripeInvoiceLike;
      const resetPatch = mapInvoiceSucceededReset(invoice);
      if (!resetPatch) return;
      const userId = await resolveUserId(admin, {
        subscriptionId: extractInvoiceSubscriptionId(invoice),
        customerId: extractStripeId(invoice.customer),
      });
      if (!userId) return;
      const { error } = await admin.from("usage_credits").update(resetPatch).eq("user_id", userId);
      if (error) throw new Error(`Failed to reset monthly PDF quota: ${error.message}`);
      return;
    }
    case "invoice.payment_failed": {
      const invoice = event.data.object as unknown as StripeInvoiceLike;
      const userId = await resolveUserId(admin, {
        subscriptionId: extractInvoiceSubscriptionId(invoice),
        customerId: extractStripeId(invoice.customer),
      });
      if (!userId) return;
      const { error } = await admin.from("subscriptions").update(mapInvoiceFailedPatch()).eq("user_id", userId);
      if (error) throw new Error(`Failed to mark subscription past_due: ${error.message}`);
      return;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object as unknown as StripeSubscriptionLike;
      const userId = await resolveUserId(admin, {
        metadataUserId: sub.metadata?.user_id,
        subscriptionId: sub.id,
        customerId: extractStripeId(sub.customer),
      });
      if (!userId) return;
      const { subscriptionPatch, usagePatch } = mapSubscriptionDeletedPatch();
      const [subRes, usageRes] = await Promise.all([
        admin.from("subscriptions").update(subscriptionPatch).eq("user_id", userId),
        admin.from("usage_credits").update(usagePatch).eq("user_id", userId),
      ]);
      if (subRes.error) throw new Error(`Failed to cancel subscription: ${subRes.error.message}`);
      if (usageRes.error) throw new Error(`Failed to revert usage limits: ${usageRes.error.message}`);
      return;
    }
    default:
      return;
  }
}
